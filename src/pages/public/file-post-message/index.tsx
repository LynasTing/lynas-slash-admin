import VConsole from 'vconsole';
import { useEffect, useRef, useState } from 'react';
import { InboxIcon, ShieldCheckIcon } from 'lucide-react';
import { Badge } from '@/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/card';
import { POST_MESSAGE_KIND_MAP, type FileReceivedMessage, type FileTransferMessage } from './types';

interface ReceivedFile {
  /**
   * 页面显示和日志使用的原始文件名
   * Original filename used by the page display and logs
   */
  fileName: string;

  /**
   * postMessage 中实际传送的载荷格式
   * Payload format actually sent through postMessage
   */
  format: FileTransferMessage['format'];

  /**
   * 文件媒体类型，用于区分图片和视频预览
   * File media type used to distinguish image and video previews
   */
  mediaType: string;

  /**
   * 为本地预览生成的临时对象地址
   * Temporary object URL generated for local preview
   */
  previewUrl: string;
}

interface ReceiverLog {
  /**
   * 日志发生的时间文本
   * Display text for when the log occurred
   */
  time: string;

  /**
   * 包含文件名的可读日志内容
   * Human-readable log content that includes the filename
   */
  message: string;
}

const isFileTransferMessage = (value: unknown): value is FileTransferMessage => {
  /**
   * 过滤同一窗口中与文件传输无关的非对象消息
   * Reject non-object messages from unrelated window events
   */
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const message = value as Partial<FileTransferMessage>;
  return (
    message.kind === POST_MESSAGE_KIND_MAP.FILE_TRANSFER &&
    (message.format === 'file' || message.format === 'blob') &&
    typeof message.fileName === 'string' &&
    typeof message.mediaType === 'string' &&
    (message.file instanceof File || message.file instanceof Blob)
  );
};

const formatFileSize = (size: number) => `${(size / 1024 / 1024).toFixed(2)} MB`;

export default function FilePostMessagePage(): React.ReactElement {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const previewUrlsRef = useRef<string[]>([]);
  const [receivedFiles, setReceivedFiles] = useState<ReceivedFile[]>([]);
  const [logs, setLogs] = useState<ReceiverLog[]>([]);

  const addLog = (message: string) => {
    setLogs(currentLogs => [
      {
        time: new Date().toLocaleTimeString(),
        message
      },
      ...currentLogs
    ]);
  };

  useEffect(() => {
    /**
     * 仅此公开联调页挂载移动端调试面板，避免把调试入口带到整个管理端
     * Mount the mobile debug panel only on this public test page to keep it out of the admin app
     */
    const mobileDebugConsole = new VConsole({ theme: 'light' });
    return () => mobileDebugConsole.destroy();
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<unknown>) => {
      /**
       * 只接收同源且来源为当前 iframe 的消息，白名单路由不等于可以信任所有窗口消息
       * Receive only messages from the same origin and the current iframe; a public route does not trust every window message
       */
      if (
        event.origin !== window.location.origin ||
        event.source !== iframeRef.current?.contentWindow ||
        !isFileTransferMessage(event.data)
      ) {
        return;
      }

      const previewUrl = URL.createObjectURL(event.data.file);
      const nextFile: ReceivedFile = {
        fileName: event.data.fileName,
        format: event.data.format,
        mediaType: event.data.mediaType,
        previewUrl
      };
      const logMessage = `收到：${event.data.fileName}（${event.data.format.toUpperCase()}，${formatFileSize(event.data.file.size)}）`;

      previewUrlsRef.current.push(previewUrl);
      setReceivedFiles(currentFiles => [nextFile, ...currentFiles]);
      addLog(logMessage);

      const receipt: FileReceivedMessage = {
        kind: POST_MESSAGE_KIND_MAP.FILE_RECEIVED,
        fileName: event.data.fileName,
        format: event.data.format
      };
      iframeRef.current?.contentWindow?.postMessage(receipt, window.location.origin);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    const previewUrls = previewUrlsRef.current;

    return () => {
      /**
       * 所有接收文件都保留到离开页面；此时统一回收对象地址，避免浏览器持续保留 Blob 引用
       * Retain all received files until leaving the page, then reclaim every object URL to avoid retaining blob references
       */
      for (const previewUrl of previewUrls) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, []);

  return (
    <main className="min-h-dvh bg-background p-3 text-foreground sm:p-5">
      <div className="mx-auto max-w-5xl">
        <Card className="gap-0 py-0">
          <CardHeader className="gap-2 border-b py-5">
            <Badge variant="info" className="w-fit">
              企业微信内置浏览器联调
            </Badge>
            <CardTitle className="text-2xl">iframe 文件 postMessage 测试</CardTitle>
            <CardDescription className="leading-6">
              在 iframe 内查看发送记录和回执，在外层查看接收记录和预览。点击右下角 vConsole 可调试当前页面。
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b py-4">
              <CardTitle className="text-base">内层 iframe</CardTitle>
              <CardDescription className="text-xs">选择单个图片或视频后立即发送</CardDescription>
            </CardHeader>
            <iframe
              ref={iframeRef}
              src="/file-post-message/child"
              title="文件发送 iframe"
              className="h-[720px] w-full border-0"
              allow="camera; microphone"
            />
          </Card>

          <Card className="gap-0 py-0">
            <CardHeader className="border-b py-4">
              <CardTitle className="text-base">外层接收与预览</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {receivedFiles.length > 0 ? (
                <div className="mt-3 space-y-4">
                  {/* 每次接收都独立保留预览卡片，避免新文件覆盖之前的测试结果 / Keep every received preview card so new files do not replace earlier test results */}
                  {receivedFiles.map(receivedFile => {
                    const isVideo = receivedFile.mediaType.startsWith('video/');

                    return (
                      <div key={receivedFile.previewUrl}>
                        <dl className="rounded-lg border bg-muted/30 p-3 text-sm">
                          <div className="flex gap-2">
                            <dt className="shrink-0 text-muted-foreground">文件名</dt>
                            <dd className="font-medium break-all">{receivedFile.fileName}</dd>
                          </div>
                          <div className="mt-2 flex gap-2">
                            <dt className="shrink-0 text-muted-foreground">载荷</dt>
                            <dd>
                              <Badge variant="secondary">{receivedFile.format.toUpperCase()}</Badge>
                            </dd>
                          </div>
                          <div className="mt-2 flex gap-2">
                            <dt className="shrink-0 text-muted-foreground">类型</dt>
                            <dd className="break-all">{receivedFile.mediaType || '未声明 MIME 类型'}</dd>
                          </div>
                        </dl>
                        <div className="mt-3 overflow-hidden rounded-lg border bg-muted/30">
                          {isVideo ? (
                            <video className="max-h-80 w-full" controls playsInline src={receivedFile.previewUrl} />
                          ) : (
                            <img
                              className="max-h-80 w-full object-contain"
                              src={receivedFile.previewUrl}
                              alt={`预览：${receivedFile.fileName}`}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-3 flex min-h-56 flex-col items-center justify-center rounded-lg border border-dashed bg-muted/30 p-4 text-center text-sm text-muted-foreground">
                  <InboxIcon className="size-8" />
                  <span className="mt-3">等待 iframe 传送文件</span>
                </div>
              )}

              <div className="mt-4 rounded-lg border bg-muted/30 p-3">
                <h3 className="flex items-center gap-2 text-sm font-medium">
                  <ShieldCheckIcon className="size-4 text-success" />
                  外层接收日志
                </h3>
                <div className="mt-2 max-h-36 space-y-2 overflow-auto text-xs">
                  {logs.length === 0 ? (
                    <p className="text-muted-foreground">尚未接收文件</p>
                  ) : (
                    /* 最近的传输记录排在最前，便于核对本次操作
                     * Show recent transfers first to help verify the latest action
                     */
                    logs.map(log => (
                      <p key={`${log.time}-${log.message}`} className="rounded-md bg-background p-2 break-all">
                        <span className="mr-2 text-muted-foreground">{log.time}</span>
                        {log.message}
                      </p>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
