export type ToolId =
  | 'json'
  | 'timestamp'
  | 'codec'
  | 'uuid'
  | 'jwt'
  | 'deeplink';

export type ToolDefinition = {
  id: ToolId;
  title: string;
  subtitle: string;
  description: string;
  accentColor: string;
  accentSoft: string;
  points: string[];
};

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    id: 'json',
    title: 'JSON 工具',
    subtitle: '格式化、压缩、校验',
    description: '适合快速查看接口返回、整理日志片段和构造示例数据。',
    accentColor: '#2563EB',
    accentSoft: '#E8F1FF',
    points: ['2 空格格式化', '单行压缩', '结构校验'],
  },
  {
    id: 'timestamp',
    title: '时间戳转换',
    subtitle: '秒级 / 毫秒级 / 日期互转',
    description: '适合接口调试、埋点排查和服务端时间字段校对。',
    accentColor: '#D97706',
    accentSoft: '#FFF3E8',
    points: ['自动识别 10/13 位', '本地时区展示', '日期转时间戳'],
  },
  {
    id: 'codec',
    title: '编码解码',
    subtitle: 'Base64 与 URL',
    description: '适合处理签名串、查询参数和调试时的文本转码。',
    accentColor: '#7C3AED',
    accentSoft: '#F3E8FF',
    points: ['Base64 编解码', 'URL 编解码', 'Unicode 兼容'],
  },
  {
    id: 'uuid',
    title: 'UUID 工具',
    subtitle: '生成与校验',
    description: '适合生成测试数据、请求 ID 和本地占位主键。',
    accentColor: '#059669',
    accentSoft: '#E7F8F1',
    points: ['批量生成 v4', '标准格式校验', '支持多条输出'],
  },
  {
    id: 'jwt',
    title: 'JWT 解析',
    subtitle: 'Header / Payload 查看',
    description: '适合排查登录态、查看过期时间和读取声明字段。',
    accentColor: '#DC2626',
    accentSoft: '#FDECEC',
    points: ['Base64URL 解析', 'exp / iat 时间展示', '签名段预览'],
  },
  {
    id: 'deeplink',
    title: 'Deep Link 调试',
    subtitle: '解析、构造、唤起',
    description: '适合调试 URL Scheme、验证链接格式，并回看应用最近收到的唤起链接。',
    accentColor: '#0F766E',
    accentSoft: '#E6FFFB',
    points: ['Scheme / Host / Path 解析', '自定义链接构造', '最近收到链接回看'],
  },
];

export function getToolDefinition(toolId: ToolId): ToolDefinition | undefined {
  return TOOL_DEFINITIONS.find((item) => item.id === toolId);
}
