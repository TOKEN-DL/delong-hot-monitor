'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Flame, Zap, TrendingUp, Bell, Settings, Plus, Play } from 'lucide-react';
import Link from 'next/link';

interface MonitorStatus {
  activeKeywords: number;
  activeFeeds: number;
  totalItems: number;
  lastRunAt: string | null;
}

interface HotItem {
  id: string;
  title: string;
  url: string;
  source: string;
  aiScore: number;
  isReal: boolean | null;
  createdAt: string;
}

export default function DashboardPage() {
  const [status, setStatus] = useState<MonitorStatus | null>(null);
  const [hotItems, setHotItems] = useState<HotItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetchStatus();
    fetchHotItems();
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/monitor');
      const data = await res.json();
      if (data.success) {
        setStatus(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch status:', error);
    }
  };

  const fetchHotItems = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/hot-items?limit=10');
      const data = await res.json();
      if (data.success) {
        setHotItems(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch hot items:', error);
    } finally {
      setLoading(false);
    }
  };

  const runMonitor = async () => {
    try {
      setRunning(true);
      const res = await fetch('/api/monitor', {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        await fetchStatus();
        await fetchHotItems();
      }
    } catch (error) {
      console.error('Failed to run monitor:', error);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500">
                <Flame className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Hot Monitor</h1>
                <p className="text-xs text-slate-400">AI驱动的热点监控工具</p>
              </div>
            </div>
            <nav className="flex items-center gap-2">
              <Link href="/dashboard">
                <Button variant="ghost" size="sm" className="text-slate-300">
                  仪表盘
                </Button>
              </Link>
              <Link href="/dashboard/keywords">
                <Button variant="ghost" size="sm" className="text-slate-300">
                  关键词
                </Button>
              </Link>
              <Link href="/dashboard/feeds">
                <Button variant="ghost" size="sm" className="text-slate-300">
                  数据源
                </Button>
              </Link>
              <Link href="/dashboard/settings">
                <Button variant="ghost" size="sm">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Status Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400">活跃关键词</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{status?.activeKeywords || 0}</div>
              <p className="text-xs text-slate-500 mt-1">正在监控的关键词</p>
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400">活跃数据源</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{status?.activeFeeds || 0}</div>
              <p className="text-xs text-slate-500 mt-1">RSS / Twitter / 爬虫</p>
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400">已发现热点</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{status?.totalItems || 0}</div>
              <p className="text-xs text-slate-500 mt-1">累计发现</p>
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-400">监控状态</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                onClick={runMonitor}
                disabled={running}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600"
              >
                {running ? (
                  <>
                    <Zap className="mr-2 h-4 w-4 animate-pulse" />
                    运行中...
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    立即运行
                  </>
                )}
              </Button>
              {status?.lastRunAt && (
                <p className="text-xs text-slate-500 mt-2">
                  上次运行: {new Date(status.lastRunAt).toLocaleString('zh-CN')}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Hot Items */}
        <Card className="border-slate-800 bg-slate-900/50 backdrop-blur">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-cyan-400" />
                  最新热点
                </CardTitle>
                <CardDescription className="text-slate-400">
                  AI分析和验证的热点内容
                </CardDescription>
              </div>
              <Button onClick={fetchHotItems} variant="outline" size="sm">
                刷新
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-slate-400">加载中...</div>
              </div>
            ) : hotItems.length === 0 ? (
              <Alert className="border-slate-800 bg-slate-950">
                <Bell className="h-4 w-4 text-slate-400" />
                <AlertDescription className="text-slate-400">
                  暂无热点数据。请先添加关键词和数据源，然后运行监控。
                </AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-4">
                {hotItems.map((item) => (
                  <div
                    key={item.id}
                    className="group flex items-start gap-4 rounded-lg border border-slate-800 bg-slate-950/50 p-4 transition-all hover:border-cyan-500/50 hover:bg-slate-900"
                  >
                    <div className="flex-1 min-w-0">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <h3 className="font-medium text-white group-hover:text-cyan-400 transition-colors line-clamp-2">
                          {item.title}
                        </h3>
                      </a>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-xs text-slate-400 border-slate-700">
                          {item.source}
                        </Badge>
                        <div className="flex items-center gap-1">
                          <Progress value={item.aiScore * 100} className="h-1.5 w-16" />
                          <span className="text-xs text-slate-400">
                            {(item.aiScore * 100).toFixed(0)}%
                          </span>
                        </div>
                        {item.isReal === false && (
                          <Badge variant="destructive" className="text-xs">
                            可能虚假
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-slate-500 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString('zh-CN')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid gap-4 md:grid-cols-3 mt-8">
          <Link href="/dashboard/keywords">
            <Card className="border-slate-800 bg-slate-900/50 backdrop-blur cursor-pointer transition-all hover:border-cyan-500/50">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/10">
                    <Plus className="h-5 w-5 text-cyan-400" />
                  </div>
                  <div>
                    <h3 className="font-medium text-white">添加关键词</h3>
                    <p className="text-sm text-slate-400">设置监控目标</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard/feeds">
            <Card className="border-slate-800 bg-slate-900/50 backdrop-blur cursor-pointer transition-all hover:border-cyan-500/50">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                    <Plus className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-medium text-white">添加数据源</h3>
                    <p className="text-sm text-slate-400">RSS / Twitter / 爬虫</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/dashboard/settings">
            <Card className="border-slate-800 bg-slate-900/50 backdrop-blur cursor-pointer transition-all hover:border-cyan-500/50">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
                    <Settings className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="font-medium text-white">通知设置</h3>
                    <p className="text-sm text-slate-400">邮件 / Webhook</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </main>
    </div>
  );
}
