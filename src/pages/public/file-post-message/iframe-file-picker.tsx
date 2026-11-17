import { useEffect, useState, type ChangeEvent } from 'react';
import { ImageIcon, VideoIcon } from 'lucide-react';
import Button from '@/ui/button';
import { Badge } from '@/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/card';
import { POST_MESSAGE_KIND_MAP, type FileReceivedMessage, type FileTransferMessage, type TransferFormat } from './types';

interface SenderLog {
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

const formatFileSize = (size: number) => `${(size / 1024 / 1024).toFixed(2)} MB`;

const isReceiptMessage = (value: unknown): value is FileReceivedMessage => {
  /**
   * 过滤同一窗口中与文件传输无关的非对象消息
   * Reject non-object messages from unrelated window events
   */
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const message = value as Partial<FileReceivedMessage>;
  return (
    message.kind === POST_MESSAGE_KIND_MAP.FILE_RECEIVED &&
    typeof message.fileName === 'string' &&
    (message.format === 'file' || message.format === 'blob')
  );
};

export default function IframeFilePicker(): React.ReactElement {
  const [videoTransferFormat, setVideoTransferFormat] = useState<TransferFormat>('file');
  const [logs, setLogs] = useState<SenderLog[]>([]);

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
    const handleReceipt = (event: MessageEvent<unknown>) => {
      /**
       * 回执只接受同源外层窗口，避免任意页面伪造接收结果
       * Only accept receipts from the same-origin parent to prevent another page forging a result
       */
      if (event.origin !== window.location.origin || event.source !== window.parent || !isReceiptMessage(event.data)) {
        return;
      }

      const logMessage = `已确认外层收到：${event.data.fileName}（${event.data.format.toUpperCase()}）`;
      addLog(logMessage);
    };

    window.addEventListener('message', handleReceipt);
    return () => window.removeEventListener('message', handleReceipt);
  }, []);

  const sendFile = (file: File, format: TransferFormat) => {
    const transferableFile = format === 'file' ? file : new Blob([file], { type: file.type });
    const payload: FileTransferMessage = {
      kind: POST_MESSAGE_KIND_MAP.FILE_TRANSFER,
      format,
      fileName: file.name,
      mediaType: file.type,
      file: transferableFile
    };
    const logMessage = `发送：${file.name}（${format.toUpperCase()}，${formatFileSize(file.size)}）`;

    window.parent.postMessage(payload, window.location.origin);
    addLog(logMessage);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    /**
     * 同一次文件选择只发送一个文件，确保日志与预览都能精确指向当前操作对象
     * Send only one file per selection so logs and previews precisely identify the active item
     */
    if (!file) {
      return;
    }

    const format = file.type.startsWith('video/') ? videoTransferFormat : 'file';
    sendFile(file, format);
    event.target.value = '';
  };

  return (
    <main className="min-h-dvh bg-background p-3 text-foreground">
      <Card className="mx-auto max-w-xl gap-0 py-0">
        <CardHeader className="gap-2 border-b py-5">
          <Badge variant="info" className="w-fit">
            iframe 文件发送端
          </Badge>
          <CardTitle className="text-xl">选择本地图片或视频</CardTitle>
          <CardDescription>图片固定发送 File；视频可切换为 File 或 Blob。每次只选择一个文件。</CardDescription>
        </CardHeader>
        <CardContent className="p-4">
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="text-sm font-medium">视频传输格式</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {/* 视频可用两种载荷对比传输结果 / Compare the two payload formats for video transfers */}
              {(['file', 'blob'] as const).map(format => (
                <Button
                  key={format}
                  type="button"
                  variant={videoTransferFormat === format ? 'default' : 'outline'}
                  className="h-10 uppercase"
                  onClick={() => setVideoTransferFormat(format)}>
                  {format}
                </Button>
              ))}
            </div>
          </div>
          <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-primary/40 bg-primary/5 px-4 text-center transition-colors hover:bg-primary/10">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ImageIcon className="size-5" />
            </span>
            <span className="mt-3 text-sm font-medium text-primary">点此选择图片或视频</span>
            <span className="mt-1 text-xs text-muted-foreground">会立即通过 postMessage 发送到外层</span>
            <span className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
              <VideoIcon className="size-3.5" />
              视频支持 File 与 Blob
            </span>
            <input className="sr-only" type="file" accept="image/*,video/*" onChange={handleFileChange} />
          </label>
        </CardContent>
      </Card>

      <Card className="mx-auto mt-3 max-w-xl gap-0 py-0">
        <CardHeader className="border-b py-4">
          <CardTitle className="text-sm">iframe 发送日志</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="max-h-48 space-y-2 overflow-auto text-xs">
            {logs.length === 0 ? (
              <p className="text-muted-foreground">尚未选择文件</p>
            ) : (
              /* 最近的传输记录排在最前，便于核对本次操作
               * Show recent transfers first to help verify the latest action
               */
              logs.map(log => (
                <p key={`${log.time}-${log.message}`} className="rounded-md bg-muted p-2 break-all">
                  <span className="mr-2 text-muted-foreground">{log.time}</span>
                  {log.message}
                </p>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
