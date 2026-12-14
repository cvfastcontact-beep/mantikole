'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { fetchApi } from '../../lib/api';
import BlurFade from '../../components/ui/blur-fade';
import ArticleDetailModal from '../../components/berita/ArticleDetailModal';
import ArticleFilterBar from '../../components/berita/ArticleFilterBar';
import ArticleGridList from '../../components/berita/ArticleGridList';
import JsonLd, { generateBreadcrumbSchema } from '../../components/JsonLd';

function ArticlesContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [articles, setArticles] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [activeArticle, setActiveArticle] = useState<any | null>(null);

  const categories = ['ALL', 'Berita', 'Pengumuman', 'Edukasi', 'Pembangunan'];

  useEffect(() => {
    setSearchQuery(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    async function loadArticles() {
      try {
        const res = await fetchApi<{ success: boolean; data: any[] }>('/articles?limit=100');
        if (res.success && Array.isArray(res.data)) {
          setArticles(res.data);
        }
      } catch (err) {
        console.error('Fetch articles error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadArticles();
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname === '/berita') {
        setActiveArticle(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const q = searchQuery.toLowerCase();
  const filteredArticles = articles.filter((art) => {
    const matchesCategory = selectedCategory === 'ALL' || art.category === selectedCategory;
    const matchesSearch =
      art.title?.toLowerCase().includes(q) ||
      art.summary?.toLowerCase().includes(q) ||
      art.content?.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const handleOpenArticle = (art: any) => {
    setActiveArticle(art);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/berita/${art.id}`);
    }

    // Increment article views in background and sync updated count
    fetchApi<{ success: boolean; data: any }>(`/articles/${art.id}`)
      .then((res) => {
        if (res.success && res.data) {
          const updatedCount = Number(res.data.views_count ?? art.views_count ?? 0) + 1;
          setArticles((prev) =>
            prev.map((item) => (item.id === art.id ? { ...item, views_count: updatedCount } : item))
          );
          setActiveArticle((prev: any) =>
            prev && prev.id === art.id ? { ...prev, views_count: updatedCount } : prev
          );
        }
      })
      .catch(() => null);
  };

  const handleCloseArticle = () => {
    setActiveArticle(null);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '/berita');
    }
  };

  return (
    <BlurFade className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-16">
      <JsonLd
        data={generateBreadcrumbSchema([
          { name: 'Beranda', url: '/' },
          { name: 'Warta & Pengumuman', url: '/berita' },
        ])}
      />
      <AnimatePresence mode="wait" initial={false}>
        {activeArticle ? (
          <ArticleDetailModal
            activeArticle={activeArticle}
            handleCloseArticle={handleCloseArticle}
            articles={articles}
            handleOpenArticle={handleOpenArticle}
          />
        ) : (
          <motion.div key="warta-listing-grid" className="space-y-10">
            {/* Page Header */}
            <div className="border-b border-slate-200/80 pb-8 space-y-3">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
                PUBLIKASI INFORMASI RESMI DESA
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-950 tracking-tight uppercase">
                Warta &amp; Berita Mantikole
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed font-normal">
                Klik pada kartu warta untuk membuka artikel secara langsung dengan transisi morphing ke halaman baca.
              </p>
            </div>

            <ArticleFilterBar
              categories={categories}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
            />

            <ArticleGridList
              loading={loading}
              filteredArticles={filteredArticles}
              searchQuery={searchQuery}
              handleOpenArticle={handleOpenArticle}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </BlurFade>
  );
}

export default function ArticlesPage() {
  return (
    <Suspense fallback={<div className="pt-32 p-12 text-center text-xs font-semibold text-slate-400">Memuat warta desa...</div>}>
      <ArticlesContent />
    </Suspense>
  );
}
