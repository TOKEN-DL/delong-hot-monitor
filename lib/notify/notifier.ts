import { prisma } from '@/lib/prisma';
import nodemailer from 'nodemailer';

export interface NotifiedItem {
  id: string;
  title: string;
  url: string;
  aiScore: number;
  source: string;
  matchedKeywords: string;
}

export class Notifier {
  private emailTransporter?: nodemailer.Transporter;

  constructor() {
    // 初始化邮件传输器
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.emailTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    }
  }

  /**
   * 批量发送通知
   */
  async sendBatch(items: NotifiedItem[]): Promise<number> {
    if (items.length === 0) return 0;

    let sentCount = 0;

    // 1. 邮件通知（汇总）
    if (this.emailTransporter && process.env.EMAIL_TO) {
      const emailSuccess = await this.sendEmail(items);
      if (emailSuccess) sentCount++;
    }

    // 2. Webhook通知（每条单独发送）
    for (const item of items) {
      const webhookSuccess = await this.sendWebhooks(item);
      if (webhookSuccess) sentCount++;

      // 记录通知历史
      await this.recordNotification(item, 'WEBHOOK');
    }

    return sentCount;
  }

  /**
   * 发送邮件通知
   */
  private async sendEmail(items: NotifiedItem[]): Promise<boolean> {
    if (!this.emailTransporter) return false;

    const to = process.env.EMAIL_TO?.split(',') || [];
    if (to.length === 0) return false;

    const html = this.buildEmailHtml(items);

    try {
      await this.emailTransporter.sendMail({
        from: process.env.EMAIL_FROM || 'Hot Monitor <noreply@hotmonitor.com>',
        to: to.join(', '),
        subject: `🔥 发现 ${items.length} 个新热点 - Hot Monitor`,
        html,
      });
      return true;
    } catch (error) {
      console.error('Email send error:', error);
      return false;
    }
  }

  /**
   * 构建邮件HTML
   */
  private buildEmailHtml(items: NotifiedItem[]): string {
    const itemsHtml = items.map(item => `
      <tr>
        <td style="padding: 16px; border-bottom: 1px solid #e5e7eb;">
          <h3 style="margin: 0 0 8px 0; color: #1f2937;">
            <a href="${item.url}" style="color: #06b6d4; text-decoration: none;">${this.escapeHtml(item.title)}</a>
          </h3>
          <p style="margin: 4px 0; color: #6b7280; font-size: 14px;">
            来源: ${this.escapeHtml(item.source)} |
            相关性: ${(item.aiScore * 100).toFixed(0)}%
          </p>
          ${item.matchedKeywords ? `
            <p style="margin: 4px 0; color: #6b7280; font-size: 14px;">
              关键词: ${this.escapeHtml(item.matchedKeywords)}
            </p>
          ` : ''}
        </td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        </style>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f9fafb;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding: 32px 16px;">
              <table width="600" align="center" cellpadding="0" cellspacing="0" style="background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <tr>
                  <td style="padding: 24px; background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%);">
                    <h1 style="margin: 0; color: white; font-size: 24px;">🔥 Hot Monitor</h1>
                    <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.9);">发现 ${items.length} 个新热点</p>
                  </td>
                </tr>
                ${itemsHtml}
                <tr>
                  <td style="padding: 16px; background-color: #f9fafb; text-align: center;">
                    <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                      由 Hot Monitor 发送 • ${new Date().toLocaleString('zh-CN')}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  /**
   * 发送Webhook通知
   */
  private async sendWebhooks(item: NotifiedItem): Promise<boolean> {
    let success = false;

    // 钉钉
    if (process.env.WEBHOOK_DINGTALK) {
      const dingSuccess = await this.sendDingTalk(item);
      if (dingSuccess) success = true;
    }

    // 企业微信
    if (process.env.WEBHOOK_WECOM) {
      const wecomSuccess = await this.sendWeCom(item);
      if (wecomSuccess) success = true;
    }

    // 飞书
    if (process.env.WEBHOOK_FEISHU) {
      const feishuSuccess = await this.sendFeishu(item);
      if (feishuSuccess) success = true;
    }

    return success;
  }

  /**
   * 发送钉钉通知
   */
  private async sendDingTalk(item: NotifiedItem): Promise<boolean> {
    try {
      const response = await fetch(process.env.WEBHOOK_DINGTALK!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          msgtype: 'markdown',
          markdown: {
            title: '🔥 新热点发现',
            text: `## 🔥 新热点发现\n\n**${this.escapeMarkdown(item.title)}**\n\n来源: ${item.source}\n相关性: ${(item.aiScore * 100).toFixed(0)}%\n\n[查看详情](${item.url})`,
          },
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * 发送企业微信通知
   */
  private async sendWeCom(item: NotifiedItem): Promise<boolean> {
    try {
      const response = await fetch(process.env.WEBHOOK_WECOM!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          msgtype: 'markdown',
          markdown: {
            content: `## 🔥 新热点发现\n\n**${this.escapeMarkdown(item.title)}**\n\n> 来源: ${item.source}\n> 相关性: ${(item.aiScore * 100).toFixed(0)}%\n\n[查看详情](${item.url})`,
          },
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * 发送飞书通知
   */
  private async sendFeishu(item: NotifiedItem): Promise<boolean> {
    try {
      const response = await fetch(process.env.WEBHOOK_FEISHU!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          msg_type: 'interactive',
          card: {
            header: {
              title: {
                content: '🔥 新热点发现',
                tag: 'plain_text',
              },
              template: 'turquoise',
            },
            elements: [
              {
                tag: 'div',
                text: {
                  content: `**${this.escapeMarkdown(item.title)}**\n来源: ${item.source}\n相关性: ${(item.aiScore * 100).toFixed(0)}%`,
                  tag: 'lark_md',
                },
              },
              {
                tag: 'action',
                actions: [
                  {
                    tag: 'button',
                    text: { content: '查看详情', tag: 'plain_text' },
                    url: item.url,
                    type: 'primary',
                  },
                ],
              },
            ],
          },
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * 记录通知历史
   */
  private async recordNotification(item: NotifiedItem, type: string): Promise<void> {
    try {
      await prisma.notification.create({
        data: {
          type,
          target: type === 'EMAIL' ? process.env.EMAIL_TO || '' : 'webhook',
          itemId: item.id,
          status: 'SENT',
          sentAt: new Date(),
        },
      });
    } catch (error) {
      console.error('Record notification error:', error);
    }
  }

  /**
   * HTML转义
   */
  private escapeHtml(text: string): string {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  /**
   * Markdown转义
   */
  private escapeMarkdown(text: string): string {
    // 简单处理，只转义关键字符
    return text.replace(/[*_`[\]]/g, '\\$&');
  }
}
