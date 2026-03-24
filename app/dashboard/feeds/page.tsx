'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Trash2, ArrowLeft, Loader2, Globe, MessageSquare, Newspaper } from 'lucide-react';
import Link from 'next/link';

interface Feed {
  id: string;
  name: string;
  url: string;
  type: string;
  active: boolean;
  lastFetchAt: string | null;
  createdAt: string;
}

export default function FeedsPage() {
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedType, setFeedType] = useState<'RSS' | 'TWITTER' | 'WEB_SCRAPER'>('RSS');
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    config: '',
  });

  useEffect(() => {
    fetchFeeds();
  }, []);

  const fetchFeeds = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/feeds');
      const data = await res.json();
      if (data.success) {
        setFeeds(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch feeds:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.url.trim()) return;

    try {
      setSaving(true);
      // Twitter配置：query存储在url字段，apiKey由服务端从环境变量获取
      const config = feedType === 'TWITTER'
        ? { query: formData.url }
        : feedType === 'WEB_SCRAPER'
        ? { urls: [formData.url] }
        : null;

      const res = await fetch('/api/feeds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          url: formData.url,
          type: feedType,
          config,
        }),
      });
      const data = await res.json();

      if (data.success) {
        setDialogOpen(false);
        setFormData({ name: '', url: '', config: '' });
        fetchFeeds();
      } else {
        alert(data.error?.message || '添加失败');
      }
    } catch (error) {
      alert('添加失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个数据源吗？')) return;

    try {
      const res = await fetch(`/api/feeds/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchFeeds();
      }
    } catch (error) {
      alert('删除失败');
    }
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    try {
      const res = await fetch(`/api/feeds/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !active }),
      });
      if (res.ok) {
        fetchFeeds();
      }
    } catch (error) {
      alert('更新失败');
    }
  };

  const getFeedIcon = (type: string) => {
    switch (type) {
      case 'RSS':
        return <Newspaper className="h-4 w-4" />;
      case 'TWITTER':
        return <MessageSquare className="h-4 w-4" />;
      case 'WEB_SCRAPER':
        return <Globe className="h-4 w-4" />;
      default:
        return <Globe className="h-4 w-4" />;
    }
  };

  const getFeedTypeName = (type: string) => {
    switch (type) {
      case 'RSS':
        return 'RSS订阅';
      case 'TWITTER':
        return 'Twitter/X';
      case 'WEB_SCRAPER':
        return '网页爬虫';
      default:
        return type;
    }
  };

  const presetFeeds = [
    { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', type: 'RSS' },
    { name: 'OpenAI Blog', url: 'https://openai.com/blog/rss.xml', type: 'RSS' },
    { name: 'Hacker News', url: 'https://news.ycombinator.com/rss', type: 'RSS' },
    { name: 'AI News', url: 'https://artificialintelligence-news.com/feed/', type: 'RSS' },
  ];

  const addPreset = (feed: typeof presetFeeds[0]) => {
    setFormData({
      name: feed.name,
      url: feed.url,
      config: '',
    });
    setFeedType(feed.type as any);
    setDialogOpen(true);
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
              <h1 className="text-xl font-bold text-white">数据源管理</h1>
              <p className="text-xs text-slate-400">管理RSS、Twitter和网页爬虫数据源</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Add Feed Card */}
        <Card className="border-slate-800 bg-slate-900/50 backdrop-blur mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-white">数据源</CardTitle>
                <CardDescription className="text-slate-400">
                  添加RSS订阅、Twitter API或网页爬虫数据源
                </CardDescription>
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-cyan-500 to-blue-500">
                    <Plus className="mr-2 h-4 w-4" />
                    添加数据源
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-900 border-slate-800 max-w-md">
                  <form onSubmit={handleSubmit}>
                    <DialogHeader>
                      <DialogTitle className="text-white">添加数据源</DialogTitle>
                      <DialogDescription className="text-slate-400">
                        选择数据源类型并填写配置信息
                      </DialogDescription>
                    </DialogHeader>
                    <Tabs value={feedType} onValueChange={(v) => setFeedType(v as any)} className="py-4">
                      <TabsList className="bg-slate-950">
                        <TabsTrigger value="RSS" className="data-[state=active]:bg-cyan-500/20">
                          RSS订阅
                        </TabsTrigger>
                        <TabsTrigger value="TWITTER" className="data-[state=active]:bg-cyan-500/20">
                          Twitter/X
                        </TabsTrigger>
                        <TabsTrigger value="WEB_SCRAPER" className="data-[state=active]:bg-cyan-500/20">
                          网页爬虫
                        </TabsTrigger>
                      </TabsList>
                      <TabsContent value="RSS" className="space-y-4 mt-4">
                        <div>
                          <Label htmlFor="rss-name" className="text-slate-300">名称</Label>
                          <Input
                            id="rss-name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="例如: TechCrunch AI"
                            className="bg-slate-950 border-slate-800"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="rss-url" className="text-slate-300">RSS URL</Label>
                          <Input
                            id="rss-url"
                            value={formData.url}
                            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                            placeholder="https://example.com/feed.xml"
                            className="bg-slate-950 border-slate-800"
                            required
                          />
                        </div>
                      </TabsContent>
                      <TabsContent value="TWITTER" className="space-y-4 mt-4">
                        <div>
                          <Label htmlFor="twitter-name" className="text-slate-300">名称</Label>
                          <Input
                            id="twitter-name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="例如: AI话题"
                            className="bg-slate-950 border-slate-800"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="twitter-query" className="text-slate-300">搜索查询</Label>
                          <Input
                            id="twitter-query"
                            value={formData.url}
                            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                            placeholder="AI programming OR Claude"
                            className="bg-slate-950 border-slate-800"
                            required
                          />
                          <p className="text-xs text-slate-500 mt-1">
                            支持 Twitter 高级搜索语法
                          </p>
                        </div>
                        <Alert className="border-amber-500/20 bg-amber-500/10">
                          <AlertDescription className="text-amber-400 text-sm">
                            Twitter API 需要在设置中配置 TwitterAPI.io 的 API Key
                          </AlertDescription>
                        </Alert>
                      </TabsContent>
                      <TabsContent value="WEB_SCRAPER" className="space-y-4 mt-4">
                        <div>
                          <Label htmlFor="scrape-name" className="text-slate-300">名称</Label>
                          <Input
                            id="scrape-name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="例如: 某科技网站"
                            className="bg-slate-950 border-slate-800"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="scrape-url" className="text-slate-300">URL</Label>
                          <Input
                            id="scrape-url"
                            value={formData.url}
                            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                            placeholder="https://example.com"
                            className="bg-slate-950 border-slate-800"
                            required
                          />
                        </div>
                        <Alert className="border-blue-500/20 bg-blue-500/10">
                          <AlertDescription className="text-blue-400 text-sm">
                            网页爬虫会自动处理频率控制，避免被封
                          </AlertDescription>
                        </Alert>
                      </TabsContent>
                    </Tabs>
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setDialogOpen(false)}
                        className="text-slate-300"
                      >
                        取消
                      </Button>
                      <Button
                        type="submit"
                        disabled={saving || !formData.name.trim() || !formData.url.trim()}
                        className="bg-gradient-to-r from-cyan-500 to-blue-500"
                      >
                        {saving ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            添加中...
                          </>
                        ) : (
                          '添加'
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
        </Card>

        {/* Preset Feeds */}
        <Card className="border-slate-800 bg-slate-900/50 backdrop-blur mb-6">
          <CardHeader>
            <CardTitle className="text-white">推荐数据源</CardTitle>
            <CardDescription className="text-slate-400">
              快速添加常用的AI和技术类RSS源
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-2">
              {presetFeeds.map((feed, index) => (
                <Button
                  key={index}
                  variant="outline"
                  onClick={() => addPreset(feed)}
                  className="justify-start border-slate-700 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-400"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {feed.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Feeds List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          </div>
        ) : feeds.length === 0 ? (
          <Alert className="border-slate-800 bg-slate-950">
            <AlertDescription className="text-slate-400">
              还没有添加任何数据源。从推荐数据源快速添加，或点击上方按钮添加自定义数据源。
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-3">
            {feeds.map((feed) => (
              <Card
                key={feed.id}
                className={`border-slate-800 bg-slate-900/50 backdrop-blur transition-all ${
                  !feed.active ? 'opacity-50' : ''
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {getFeedIcon(feed.type)}
                        <h3 className="font-medium text-white">{feed.name}</h3>
                        <Badge
                          variant="outline"
                          className="text-slate-400 border-slate-700"
                        >
                          {getFeedTypeName(feed.type)}
                        </Badge>
                        <Badge
                          variant={feed.active ? 'default' : 'secondary'}
                          className={feed.active ? 'bg-cyan-500/20 text-cyan-400' : ''}
                        >
                          {feed.active ? '活跃' : '已停用'}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-400 mt-1 truncate">{feed.url}</p>
                      {feed.lastFetchAt && (
                        <p className="text-xs text-slate-500 mt-2">
                          最后抓取: {new Date(feed.lastFetchAt).toLocaleString('zh-CN')}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleActive(feed.id, feed.active)}
                        className="text-slate-400"
                      >
                        {feed.active ? '停用' : '启用'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(feed.id)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
