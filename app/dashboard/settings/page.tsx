'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Bell, Mail, Webhook, Save } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function SettingsPage() {
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    // TODO: 实现保存设置
    setTimeout(() => {
      setSaving(false);
      alert('设置已保存（演示）');
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white">系统设置</h1>
              <p className="text-xs text-slate-400">配置通知和API密钥</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="space-y-6">
          {/* Email Settings */}
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Mail className="h-5 w-5 text-cyan-400" />
                邮件通知
              </CardTitle>
              <CardDescription className="text-slate-400">
                配置SMTP服务器以接收邮件通知
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="smtp-host" className="text-slate-300">SMTP服务器</Label>
                  <Input
                    id="smtp-host"
                    defaultValue="smtp.gmail.com"
                    className="bg-slate-950 border-slate-800"
                  />
                </div>
                <div>
                  <Label htmlFor="smtp-port" className="text-slate-300">端口</Label>
                  <Input
                    id="smtp-port"
                    defaultValue="587"
                    className="bg-slate-950 border-slate-800"
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="smtp-user" className="text-slate-300">用户名</Label>
                  <Input
                    id="smtp-user"
                    type="email"
                    placeholder="your-email@gmail.com"
                    className="bg-slate-950 border-slate-800"
                  />
                </div>
                <div>
                  <Label htmlFor="smtp-pass" className="text-slate-300">密码</Label>
                  <Input
                    id="smtp-pass"
                    type="password"
                    placeholder="应用专用密码"
                    className="bg-slate-950 border-slate-800"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="email-to" className="text-slate-300">接收邮箱</Label>
                <Input
                  id="email-to"
                  type="email"
                  placeholder="your-email@example.com"
                  className="bg-slate-950 border-slate-800"
                />
              </div>
              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                Gmail用户需要使用应用专用密码
              </Badge>
            </CardContent>
          </Card>

          {/* Webhook Settings */}
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Webhook className="h-5 w-5 text-cyan-400" />
                Webhook通知
              </CardTitle>
              <CardDescription className="text-slate-400">
                配置钉钉、企业微信、飞书等Webhook
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="webhook-dingtalk" className="text-slate-300">钉钉 Webhook</Label>
                <Input
                  id="webhook-dingtalk"
                  placeholder="https://oapi.dingtalk.com/robot/send?access_token=..."
                  className="bg-slate-950 border-slate-800"
                />
              </div>
              <div>
                <Label htmlFor="webhook-wecom" className="text-slate-300">企业微信 Webhook</Label>
                <Input
                  id="webhook-wecom"
                  placeholder="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..."
                  className="bg-slate-950 border-slate-800"
                />
              </div>
              <div>
                <Label htmlFor="webhook-feishu" className="text-slate-300">飞书 Webhook</Label>
                <Input
                  id="webhook-feishu"
                  placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
                  className="bg-slate-950 border-slate-800"
                />
              </div>
            </CardContent>
          </Card>

          {/* AI Settings */}
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Bell className="h-5 w-5 text-cyan-400" />
                AI服务
              </CardTitle>
              <CardDescription className="text-slate-400">
                配置OpenRouter API密钥
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="openrouter-key" className="text-slate-300">OpenRouter API Key</Label>
                <Input
                  id="openrouter-key"
                  type="password"
                  placeholder="sk-or-..."
                  className="bg-slate-950 border-slate-800"
                />
                <p className="text-xs text-slate-500 mt-2">
                  在 <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">openrouter.ai</a> 获取API密钥
                </p>
              </div>
              <div>
                <Label htmlFor="twitter-key" className="text-slate-300">TwitterAPI.io Key</Label>
                <Input
                  id="twitter-key"
                  type="password"
                  placeholder="可选，用于Twitter数据源"
                  className="bg-slate-950 border-slate-800"
                />
                <p className="text-xs text-slate-500 mt-2">
                  在 <a href="https://twitterapi.io" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">twitterapi.io</a> 获取免费API额度
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-gradient-to-r from-cyan-500 to-blue-500"
            >
              {saving ? (
                '保存中...'
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  保存设置
                </>
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
