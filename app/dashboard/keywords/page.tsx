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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Trash2, Edit, ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

interface Keyword {
  id: string;
  word: string;
  description: string | null;
  active: boolean;
  group: string | null;
  createdAt: string;
}

export default function KeywordsPage() {
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    word: '',
    description: '',
    group: '',
  });

  useEffect(() => {
    fetchKeywords();
  }, []);

  const fetchKeywords = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/keywords');
      const data = await res.json();
      if (data.success) {
        setKeywords(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch keywords:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.word.trim()) return;

    try {
      setSaving(true);
      const res = await fetch('/api/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (data.success) {
        setDialogOpen(false);
        setFormData({ word: '', description: '', group: '' });
        fetchKeywords();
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
    if (!confirm('确定要删除这个关键词吗？')) return;

    try {
      const res = await fetch(`/api/keywords/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchKeywords();
      }
    } catch (error) {
      alert('删除失败');
    }
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    try {
      const res = await fetch(`/api/keywords/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !active }),
      });
      if (res.ok) {
        fetchKeywords();
      }
    } catch (error) {
      alert('更新失败');
    }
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
              <h1 className="text-xl font-bold text-white">关键词管理</h1>
              <p className="text-xs text-slate-400">管理你要监控的关键词</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Add Keyword Card */}
        <Card className="border-slate-800 bg-slate-900/50 backdrop-blur mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-white">监控关键词</CardTitle>
                <CardDescription className="text-slate-400">
                  添加你想监控的关键词，AI会智能匹配相关内容
                </CardDescription>
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-cyan-500 to-blue-500">
                    <Plus className="mr-2 h-4 w-4" />
                    添加关键词
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-900 border-slate-800">
                  <form onSubmit={handleSubmit}>
                    <DialogHeader>
                      <DialogTitle className="text-white">添加关键词</DialogTitle>
                      <DialogDescription className="text-slate-400">
                        输入你要监控的关键词
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div>
                        <Label htmlFor="word" className="text-slate-300">关键词</Label>
                        <Input
                          id="word"
                          value={formData.word}
                          onChange={(e) => setFormData({ ...formData, word: e.target.value })}
                          placeholder="例如: AI编程、Claude、GPT-4"
                          className="bg-slate-950 border-slate-800"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="description" className="text-slate-300">描述（可选）</Label>
                        <Textarea
                          id="description"
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          placeholder="描述这个关键词的监控目的..."
                          className="bg-slate-950 border-slate-800"
                          rows={3}
                        />
                      </div>
                      <div>
                        <Label htmlFor="group" className="text-slate-300">分组（可选）</Label>
                        <Input
                          id="group"
                          value={formData.group}
                          onChange={(e) => setFormData({ ...formData, group: e.target.value })}
                          placeholder="例如: AI工具、行业动态"
                          className="bg-slate-950 border-slate-800"
                        />
                      </div>
                    </div>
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
                        disabled={saving || !formData.word.trim()}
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

        {/* Keywords List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          </div>
        ) : keywords.length === 0 ? (
          <Alert className="border-slate-800 bg-slate-950">
            <AlertDescription className="text-slate-400">
              还没有添加任何关键词。点击上方按钮添加你的第一个关键词。
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-3">
            {keywords.map((keyword) => (
              <Card
                key={keyword.id}
                className={`border-slate-800 bg-slate-900/50 backdrop-blur transition-all ${
                  !keyword.active ? 'opacity-50' : ''
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-white">{keyword.word}</h3>
                        <Badge
                          variant={keyword.active ? 'default' : 'secondary'}
                          className={keyword.active ? 'bg-cyan-500/20 text-cyan-400' : ''}
                        >
                          {keyword.active ? '活跃' : '已停用'}
                        </Badge>
                        {keyword.group && (
                          <Badge variant="outline" className="text-slate-400 border-slate-700">
                            {keyword.group}
                          </Badge>
                        )}
                      </div>
                      {keyword.description && (
                        <p className="text-sm text-slate-400 mt-1">{keyword.description}</p>
                      )}
                      <p className="text-xs text-slate-500 mt-2">
                        添加于 {new Date(keyword.createdAt).toLocaleString('zh-CN')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleActive(keyword.id, keyword.active)}
                        className="text-slate-400"
                      >
                        {keyword.active ? '停用' : '启用'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(keyword.id)}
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
