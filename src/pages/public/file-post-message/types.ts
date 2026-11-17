export const POST_MESSAGE_KIND_MAP = {
  FILE_TRANSFER: 'file-transfer',
  FILE_RECEIVED: 'file-received'
} as const;

export type TransferFormat = 'file' | 'blob';

export interface FileTransferMessage {
  /**
   * postMessage 消息类别，用于防止接收端误处理其他页面消息
   * Message category that prevents the receiver from handling messages from other pages
   */
  kind: typeof POST_MESSAGE_KIND_MAP.FILE_TRANSFER;

  /**
   * 当前传输使用 File 还是 Blob
   * Whether the current transfer uses File or Blob
   */
  format: TransferFormat;

  /**
   * 原始文件名；Blob 本身不携带名称，因此始终单独传递
   * Original filename; blobs do not carry a name, so it is always sent separately
   */
  fileName: string;

  /**
   * 用于预览和展示的媒体 MIME 类型
   * Media MIME type used for previewing and display
   */
  mediaType: string;

  /**
   * 文件内容，经过结构化克隆后仍保持 File 或 Blob 实例
   * File content that remains a File or Blob instance after structured cloning
   */
  file: File | Blob;
}

export interface FileReceivedMessage {
  /**
   * 回执消息类别，供 iframe 确认外层已收到文件
   * Receipt category used by the iframe to confirm the outer page received the file
   */
  kind: typeof POST_MESSAGE_KIND_MAP.FILE_RECEIVED;

  /**
   * 已收到文件的原始名称
   * Original name of the received file
   */
  fileName: string;

  /**
   * 已收到文件的传输载荷格式
   * Transfer payload format of the received file
   */
  format: TransferFormat;
}
