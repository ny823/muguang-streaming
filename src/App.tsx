import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent as ReactMouseEvent } from 'react'
import type Hls from 'hls.js'
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  History,
  Info,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { movies } from './data'
import type { Episode, Movie } from './data'

type Category = '全部' | '电影' | '电视剧' | '动画'
type SortKey = '推荐' | '最新' | '片长'
type DrawerTab = '收藏' | '历史'

const categories: Category[] = ['电影', '电视剧', '动画']

function readStoredIds(key: string) {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter(
      (id): id is string => typeof id === 'string' && movies.some((movie) => movie.id === id),
    )
  } catch {
    return []
  }
}

function closeOnBackdrop(event: ReactMouseEvent<HTMLDivElement>, close: () => void) {
  if (event.target === event.currentTarget) close()
}

function preconnectToVideo(videoUrl: string) {
  const origin = new URL(videoUrl).origin
  if (document.head.querySelector(`link[rel="preconnect"][href="${origin}"]`)) return
  const link = document.createElement('link')
  link.rel = 'preconnect'
  link.href = origin
  if (videoUrl.endsWith('.m3u8')) link.crossOrigin = 'anonymous'
  document.head.appendChild(link)
}

function prepareVideo(videoUrl: string) {
  preconnectToVideo(videoUrl)
  if (videoUrl.endsWith('.m3u8')) void import('hls.js')
}

function firstVideo(movie: Movie): string {
  if (movie.episodes?.length) return movie.episodes[0].video
  return movie.video ?? ''
}

function formatRuntime(movie: Movie): string {
  if (movie.episodes?.length) return `${movie.episodes.length} 集`
  if (movie.duration > 0) return `${movie.duration} 分钟`
  return '片长未知'
}

function asset(url: string): string {
  if (/^(https?:|data:)/.test(url)) return url
  return import.meta.env.BASE_URL + url.replace(/^\//, '')
}

function posterSrcSet(movie: Movie): string {
  const seen = new Set<string>()
  return ([
    [movie.posterThumbnail, 320],
    [movie.posterMobile, 640],
    [movie.posterMedium, 960],
    [movie.poster, 1792],
  ] as Array<[string, number]>)
    .filter(([url]) => Boolean(url) && !seen.has(url) && seen.add(url))
    .map(([url, width]) => `${asset(url)} ${width}w`)
    .join(', ')
}

interface VideoPlayerProps {
  src: string
  poster: string
  onError: () => void
}

function VideoPlayer({ src, poster, onError }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const activeRef = useRef(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    activeRef.current = true
    let hls: Hls | null = null
    let cancelled = false

    const setupVideo = async () => {
      if (src.endsWith('.m3u8') && !video.canPlayType('application/vnd.apple.mpegurl')) {
        const { default: Hls } = await import('hls.js')
        if (cancelled) return
        if (!Hls.isSupported()) {
          onError()
          return
        }
        hls = new Hls({
          enableWorker: true,
          capLevelToPlayerSize: true,
          maxBufferLength: 20,
          maxMaxBufferLength: 60,
          startFragPrefetch: true,
        })
        hls.loadSource(src)
        hls.attachMedia(video)
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          void video.play().catch(() => {})
        })
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal && !cancelled) onError()
        })
      } else {
        video.src = src
        void video.play().catch(() => {})
      }
    }

    void setupVideo().catch(() => {
      if (!cancelled) onError()
    })

    return () => {
      activeRef.current = false
      cancelled = true
      hls?.destroy()
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [src, onError])

  return (
    <video
      ref={videoRef}
      poster={poster}
      controls
      autoPlay
      playsInline
      preload="auto"
      onError={() => {
        if (activeRef.current) onError()
      }}
    />
  )
}

interface MovieCardProps {
  movie: Movie
  index: number
  isFavorite: boolean
  onSelect: (movie: Movie) => void
  onPlay: (movie: Movie) => void
  onToggleFavorite: (id: string) => void
}

function MovieCard({
  movie,
  index,
  isFavorite,
  onSelect,
  onPlay,
  onToggleFavorite,
}: MovieCardProps) {
  return (
    <article
      className="movie-card"
      style={{ '--delay': `${index * 70}ms`, '--card-accent': movie.accent } as CSSProperties}
    >
      <div className="movie-artwork">
        <button className="artwork-button" onClick={() => onSelect(movie)} aria-label={`查看《${movie.title}》详情`}>
          <img
            src={asset(movie.posterThumbnail)}
            srcSet={posterSrcSet(movie)}
            sizes="(max-width: 1024px) 50vw, 320px"
            alt={`${movie.title}艺术封面`}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
        </button>
        <span className="free-badge"><span />免费</span>
        <button
          className={`card-favorite ${isFavorite ? 'is-favorite' : ''}`}
          onClick={() => onToggleFavorite(movie.id)}
          aria-label={isFavorite ? `取消收藏${movie.title}` : `收藏${movie.title}`}
        >
          {isFavorite ? <Check size={17} /> : <Plus size={18} />}
        </button>
        <button className="card-play" onPointerEnter={() => prepareVideo(firstVideo(movie))} onClick={() => onPlay(movie)} aria-label={`播放${movie.title}`}>
          <Play size={21} fill="currentColor" />
        </button>
        <span className="card-duration">{formatRuntime(movie)}</span>
      </div>
      <div className="movie-card-body">
        <div className="movie-card-heading">
          <button onClick={() => onSelect(movie)}>{movie.title}</button>
          {movie.year > 0 && <span>{movie.year}</span>}
        </div>
        <p>{movie.originalTitle}</p>
        <div className="movie-tags">
          {movie.genres.slice(0, 3).map((genre) => <span key={genre}>{genre}</span>)}
        </div>
      </div>
    </article>
  )
}

interface Playing {
  movie: Movie
  episode: Episode | null
  video: string
  title: string
  subtitle: string
  playbackLabel: string
}

export default function App() {
  const [featuredIndex, setFeaturedIndex] = useState(0)
  const [category, setCategory] = useState<Category>('全部')
  const [activeNav, setActiveNav] = useState('首页')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('推荐')
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null)
  const [playing, setPlaying] = useState<Playing | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('收藏')
  const [infoOpen, setInfoOpen] = useState(false)
  const [favorites, setFavorites] = useState<string[]>(() => readStoredIds('muguang-favorites'))
  const [history, setHistory] = useState<string[]>(() => readStoredIds('muguang-history'))
  const [toast, setToast] = useState('')
  const [videoError, setVideoError] = useState(false)
  const [videoKey, setVideoKey] = useState(0)
  const searchRef = useRef<HTMLInputElement>(null)
  const handleVideoError = useCallback(() => setVideoError(true), [])

  const featuredMovies = movies.slice(0, 6)
  const featured = featuredMovies[featuredIndex]
  const featuredIsFavorite = favorites.includes(featured.id)

  const filteredMovies = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    const result = movies.filter((movie) => {
      const matchesCategory = category === '全部' || movie.type === category
      const searchable = [movie.title, movie.originalTitle, movie.description, ...movie.genres]
        .join(' ')
        .toLocaleLowerCase()
      return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery))
    })

    if (sort === '最新') return [...result].sort((a, b) => b.year - a.year)
    if (sort === '片长') return [...result].sort((a, b) => (a.duration || Number.POSITIVE_INFINITY) - (b.duration || Number.POSITIVE_INFINITY))
    return result
  }, [category, query, sort])

  const favoriteMovies = favorites
    .map((id) => movies.find((movie) => movie.id === id))
    .filter((movie): movie is Movie => Boolean(movie))
  const historyMovies = history
    .map((id) => movies.find((movie) => movie.id === id))
    .filter((movie): movie is Movie => Boolean(movie))

  useEffect(() => {
    localStorage.setItem('muguang-favorites', JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    localStorage.setItem('muguang-history', JSON.stringify(history))
  }, [history])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2400)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedMovie(null)
        setPlaying(null)
        setDrawerOpen(false)
        setInfoOpen(false)
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    const hasOverlay = Boolean(selectedMovie || playing || drawerOpen || infoOpen)
    document.body.style.overflow = hasOverlay ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [selectedMovie, playing, drawerOpen, infoOpen])

  const scrollToLibrary = () => {
    window.setTimeout(() => {
      document.getElementById('library')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 0)
  }

  const goHome = () => {
    setActiveNav('首页')
    setCategory('全部')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const browse = (label: string, nextCategory: Category) => {
    setActiveNav(label)
    setCategory(nextCategory)
    scrollToLibrary()
  }

  const toggleFavorite = (id: string) => {
    const isFavorite = favorites.includes(id)
    setFavorites((current) => isFavorite ? current.filter((item) => item !== id) : [id, ...current])
    setToast(isFavorite ? '已从我的片单移除' : '已加入我的片单')
  }

  const playMovie = (movie: Movie, episode?: Episode) => {
    const activeEpisode = episode ?? (movie.episodes?.length ? movie.episodes[0] : null)
    const video = activeEpisode?.video ?? movie.video ?? ''
    if (!video) return
    prepareVideo(video)
    setSelectedMovie(null)
    setDrawerOpen(false)
    setPlaying({
      movie,
      episode: activeEpisode,
      video,
      title: movie.title,
      subtitle: activeEpisode ? activeEpisode.title : movie.originalTitle,
      playbackLabel: activeEpisode?.playbackLabel ?? movie.playbackLabel ?? '',
    })
    setVideoError(false)
    setHistory((current) => [movie.id, ...current.filter((id) => id !== movie.id)])
  }

  const changeFeatured = (direction: number) => {
    setFeaturedIndex((current) => (current + direction + featuredMovies.length) % featuredMovies.length)
  }

  const openDrawer = (tab: DrawerTab = '收藏') => {
    setDrawerTab(tab)
    setDrawerOpen(true)
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <button className="brand" onClick={goHome} aria-label="幕光首页">
            <span className="brand-symbol"><Clapperboard size={21} strokeWidth={1.8} /></span>
            <span className="brand-name">幕光<small>MUGUANG</small></span>
          </button>
          <nav className="desktop-nav" aria-label="主导航">
            {['首页', '电影', '电视剧', '动画'].map((item) => (
              <button
                key={item}
                className={activeNav === item ? 'active' : ''}
                onClick={() => item === '首页' ? goHome() : browse(item, item as Category)}
              >
                {item}
              </button>
            ))}
          </nav>
          <div className="header-actions">
            <label className="search-box">
              <Search size={17} />
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  if (event.target.value) scrollToLibrary()
                }}
                placeholder="搜索影片、类型…"
                aria-label="搜索影片"
              />
              {query ? (
                <button onClick={() => setQuery('')} aria-label="清空搜索" type="button"><X size={15} /></button>
              ) : <kbd>Ctrl K</kbd>}
            </label>
            <button className="watchlist-button" onClick={() => openDrawer()}>
              <Bookmark size={18} />
              <span>我的片单</span>
              {favorites.length > 0 && <b>{favorites.length}</b>}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero" aria-label="本周精选影片">
          <img
            key={featured.id}
            className="hero-backdrop"
            src={asset(featured.poster)}
            srcSet={posterSrcSet(featured)}
            sizes="100vw"
            alt=""
            decoding="async"
            fetchPriority="high"
          />
          <div className="hero-overlay" />
          <div className="hero-grain" />
          <div className="hero-inner">
            <div className="hero-copy" key={`${featured.id}-copy`}>
              <div className="eyebrow"><Sparkles size={14} />本周编辑精选<span>NO. 0{featuredIndex + 1}</span></div>
              <h1>{featured.title}</h1>
              <p className="hero-original">{featured.originalTitle}</p>
              <div className="hero-meta">
                {featured.year > 0 && <><span>{featured.year}</span><i /></>}
                <span>{formatRuntime(featured)}</span><i />
                <span>{featured.genres.join(' / ')}</span>
                <strong><ShieldCheck size={14} />开放授权</strong>
              </div>
              <p className="hero-tagline">{featured.tagline}</p>
              <p className="hero-description">{featured.description}</p>
              <div className="hero-actions">
                <button className="primary-button" onPointerEnter={() => prepareVideo(firstVideo(featured))} onClick={() => playMovie(featured)}>
                  <Play size={19} fill="currentColor" />立即观看
                </button>
                <button className="secondary-button" onClick={() => toggleFavorite(featured.id)}>
                  {featuredIsFavorite ? <Check size={19} /> : <Plus size={20} />}
                  {featuredIsFavorite ? '已在片单' : '加入片单'}
                </button>
              </div>
            </div>
            <div className="hero-footer">
              <button className="hero-details-link" onClick={() => setSelectedMovie(featured)}>
                查看影片详情<ArrowRight size={16} />
              </button>
              <div className="featured-switcher">
                <div className="featured-thumbnails">
                  {featuredMovies.map((movie, index) => (
                    <button
                      key={movie.id}
                      className={featuredIndex === index ? 'active' : ''}
                      onClick={() => setFeaturedIndex(index)}
                      aria-label={`精选${movie.title}`}
                    >
                      <img src={asset(movie.posterThumbnail)} alt="" decoding="async" fetchPriority="low" />
                    </button>
                  ))}
                </div>
                <div className="featured-arrows">
                  <button onClick={() => changeFeatured(-1)} aria-label="上一部精选"><ChevronLeft size={19} /></button>
                  <button onClick={() => changeFeatured(1)} aria-label="下一部精选"><ChevronRight size={19} /></button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="value-strip" aria-label="平台特点">
          <div className="value-intro"><span>FREE TO WATCH</span><p>好故事，不必等待。</p></div>
          <div className="value-item"><strong>0<small>元</small></strong><span>自由观看</span></div>
          <div className="value-item"><strong>100<small>%</small></strong><span>来源清晰</span></div>
          <div className="value-item"><strong>{movies.length}<small>部</small></strong><span>开放佳作</span></div>
          <div className="value-note"><ShieldCheck size={20} /><span>无会员门槛<br />无隐藏付费</span></div>
        </section>

        <section className="library-section" id="library">
          <div className="section-heading">
            <div>
              <span className="section-kicker">CURATED FOR YOU</span>
              <h2>此刻，值得一看<span>。</span></h2>
              <p>从开放电影到独立短片，发现可以自由观看的好作品。</p>
            </div>
            <div className="library-count"><strong>{String(filteredMovies.length).padStart(2, '0')}</strong><span>部影片</span></div>
          </div>

          <div className="library-toolbar">
            <div className="category-tabs" role="tablist" aria-label="影片类型">
              {categories.map((item) => (
                <button
                  key={item}
                  role="tab"
                  aria-selected={category === item}
                  className={category === item ? 'active' : ''}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <label className="sort-select">
              <span>排序</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
                <option value="推荐">编辑精选</option>
                <option value="最新">年份最新</option>
                <option value="片长">片长最短</option>
              </select>
            </label>
          </div>

          {query && (
            <div className="search-summary">
              <Search size={16} />“{query}” 的搜索结果
              <button onClick={() => setQuery('')}>清除搜索<X size={14} /></button>
            </div>
          )}

          {filteredMovies.length > 0 ? (
            <div className="movie-grid">
              {filteredMovies.map((movie, index) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  index={index}
                  isFavorite={favorites.includes(movie.id)}
                  onSelect={setSelectedMovie}
                  onPlay={playMovie}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span><Film size={30} /></span>
              <h3>{query ? '暂时没有找到相关影片' : `「${category}」片库正在筹备`}</h3>
              <p>{query ? '换个关键词，或者浏览全部开放片单。' : '我们正在接入更多合法免费片源，敬请期待。'}</p>
              <button className="primary-button" onClick={() => { setQuery(''); setCategory('全部') }}>查看全部影片</button>
            </div>
          )}
        </section>

        <section className="source-promise">
          <div className="promise-icon"><ShieldCheck size={30} strokeWidth={1.5} /></div>
          <div className="promise-copy">
            <span>OUR CONTENT PROMISE</span>
            <h2>每一份免费，都有清晰来源。</h2>
            <p>幕光只收录公共版权、开放授权、版权方授权与官方免费内容。尊重创作，也让观看更安心。</p>
          </div>
          <button className="text-button" onClick={() => setInfoOpen(true)}>了解片源原则<ArrowRight size={17} /></button>
        </section>

        <section className="closing-section">
          <span className="section-kicker">A LITTLE LIGHT, A GOOD STORY</span>
          <h2>留一点时间，<br />给一个好故事。</h2>
          <button className="primary-button" onClick={() => playMovie(featuredMovies[(featuredIndex + 1) % featuredMovies.length])}>
            <Play size={18} fill="currentColor" />随机看一部
          </button>
          <div className="closing-orbit orbit-one" />
          <div className="closing-orbit orbit-two" />
          <Clapperboard className="closing-icon" size={170} strokeWidth={0.6} />
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-brand"><Clapperboard size={18} />幕光<span>MUGUANG</span></div>
        <p>正版免费影视发现平台 · 当前为产品演示</p>
        <div><button onClick={() => setInfoOpen(true)}>版权说明</button><span>© 2026 MUGUANG</span></div>
      </footer>

      <nav className="mobile-nav" aria-label="移动端导航">
        <button className={activeNav === '首页' ? 'active' : ''} onClick={goHome}><Clapperboard size={20} /><span>首页</span></button>
        <button onClick={() => { searchRef.current?.focus(); scrollToLibrary() }}><Search size={20} /><span>搜索</span></button>
        <button className={activeNav === '电影' ? 'active' : ''} onClick={() => browse('电影', '电影')}><Film size={20} /><span>片库</span></button>
        <button onClick={() => openDrawer()}><Bookmark size={20} /><span>片单</span></button>
      </nav>

      {selectedMovie && (
        <div className="modal-backdrop" onClick={(event) => closeOnBackdrop(event, () => setSelectedMovie(null))}>
          <section className="detail-modal" role="dialog" aria-modal="true" aria-label={`${selectedMovie.title}影片详情`}>
            <button className="modal-close" onClick={() => setSelectedMovie(null)} aria-label="关闭详情"><X size={21} /></button>
            <div className="detail-artwork">
              <img
                src={asset(selectedMovie.posterMedium)}
                srcSet={posterSrcSet(selectedMovie)}
                sizes="(max-width: 700px) calc(100vw - 24px), 900px"
                alt={`${selectedMovie.title}艺术封面`}
                decoding="async"
              />
              <div />
              <span>{selectedMovie.originalTitle}</span>
            </div>
            <div className="detail-content">
              <div className="detail-heading">
                <div><span className="detail-label">MUGUANG SELECTION</span><h2>{selectedMovie.title}</h2></div>
                <span className="detail-free"><span />免费观看</span>
              </div>
              <div className="detail-meta">
                {selectedMovie.year > 0 && <span>{selectedMovie.year}</span>}<span>{formatRuntime(selectedMovie)}</span>
                <span>{selectedMovie.country}</span><span>{selectedMovie.language}</span>
                {selectedMovie.genres.map((genre) => <span key={genre}>{genre}</span>)}
              </div>
              <p className="detail-tagline">{selectedMovie.tagline}</p>
              <p className="detail-description">{selectedMovie.description}</p>
              {selectedMovie.episodes && selectedMovie.episodes.length > 0 && (
                <div className="episode-list">
                  <div className="episode-list-title">剧集列表 · 共 {selectedMovie.episodes.length} 集</div>
                  {selectedMovie.episodes.map((episode, index) => (
                    <button key={episode.id} className="episode-item" onClick={() => playMovie(selectedMovie, episode)}>
                      <span className="episode-index">{String(index + 1).padStart(2, '0')}</span>
                      <span className="episode-name">{episode.title}</span>
                      <Play size={15} fill="currentColor" />
                    </button>
                  ))}
                </div>
              )}
              <div className="detail-actions">
                <button className="primary-button" onPointerEnter={() => prepareVideo(firstVideo(selectedMovie))} onClick={() => playMovie(selectedMovie)}><Play size={18} fill="currentColor" />立即观看</button>
                <button className="secondary-button" onClick={() => toggleFavorite(selectedMovie.id)}>
                  {favorites.includes(selectedMovie.id) ? <Check size={18} /> : <Plus size={19} />}
                  {favorites.includes(selectedMovie.id) ? '已在片单' : '加入片单'}
                </button>
              </div>
              <div className="source-card">
                <ShieldCheck size={24} />
                <div><span>观看来源</span><strong>{selectedMovie.source}</strong><p>{selectedMovie.license} · {selectedMovie.episodes?.length ? `共 ${selectedMovie.episodes.length} 集` : selectedMovie.playbackLabel} · 需要联网</p></div>
                <span className="verified">已核验来源</span>
              </div>
              <p className="artwork-note">影片封面为平台原创视觉设计，影片权利归原权利人所有。</p>
            </div>
          </section>
        </div>
      )}

      {playing && (
        <div className="modal-backdrop player-backdrop" onClick={(event) => closeOnBackdrop(event, () => setPlaying(null))}>
          <section className="player-modal" role="dialog" aria-modal="true" aria-label={`正在播放${playing.title}`}>
            <div className="player-heading">
              <div><span>NOW PLAYING</span><h2>{playing.title}<small>{playing.subtitle}</small></h2></div>
              <button onClick={() => setPlaying(null)} aria-label="关闭播放器"><X size={23} /></button>
            </div>
            <div className="video-frame">
              {videoError ? (
                <div className="video-error">
                  <Film size={38} />
                  <h3>片源暂时无法连接</h3>
                  <p>请检查网络，或稍后重试。</p>
                  <button className="secondary-button" onClick={() => { setVideoError(false); setVideoKey((key) => key + 1) }}>重新加载</button>
                </div>
              ) : (
                <VideoPlayer
                  key={`${playing.movie.id}-${playing.video}-${videoKey}`}
                  src={playing.video}
                  poster={asset(playing.movie.posterMedium)}
                  onError={handleVideoError}
                />
              )}
            </div>
            <div className="player-footer">
              <span><ShieldCheck size={16} />{playing.movie.source} · {playing.playbackLabel}</span>
              <button onClick={() => { setPlaying(null); setSelectedMovie(playing.movie) }}>影片详情<ArrowRight size={15} /></button>
            </div>
          </section>
        </div>
      )}

      {drawerOpen && (
        <div className="drawer-backdrop" onClick={(event) => closeOnBackdrop(event, () => setDrawerOpen(false))}>
          <aside className="library-drawer" role="dialog" aria-modal="true" aria-label="我的影视库">
            <div className="drawer-heading">
              <div><span>YOUR SPACE</span><h2>我的影视库</h2></div>
              <button onClick={() => setDrawerOpen(false)} aria-label="关闭我的影视库"><X size={21} /></button>
            </div>
            <div className="drawer-tabs">
              <button className={drawerTab === '收藏' ? 'active' : ''} onClick={() => setDrawerTab('收藏')}><Bookmark size={17} />我的片单<span>{favorites.length}</span></button>
              <button className={drawerTab === '历史' ? 'active' : ''} onClick={() => setDrawerTab('历史')}><History size={17} />观看记录<span>{history.length}</span></button>
            </div>
            <div className="drawer-list">
              {(drawerTab === '收藏' ? favoriteMovies : historyMovies).length === 0 ? (
                <div className="drawer-empty">
                  {drawerTab === '收藏' ? <Bookmark size={32} /> : <History size={32} />}
                  <h3>{drawerTab === '收藏' ? '片单还是空的' : '还没有观看记录'}</h3>
                  <p>{drawerTab === '收藏' ? '遇到喜欢的影片，就把它收藏在这里。' : '看完一部好电影，再回来看看。'}</p>
                  <button onClick={() => { setDrawerOpen(false); browse('电影', '全部') }}>去发现影片<ArrowRight size={16} /></button>
                </div>
              ) : (
                (drawerTab === '收藏' ? favoriteMovies : historyMovies).map((movie, index) => (
                  <article className="drawer-movie" key={movie.id}>
                    <button className="drawer-poster" onClick={() => { setDrawerOpen(false); setSelectedMovie(movie) }}><img src={asset(movie.posterThumbnail)} alt="" decoding="async" /></button>
                    <div className="drawer-movie-info">
                      {drawerTab === '历史' && index === 0 && <span className="recent-label">最近观看</span>}
                      <h3>{movie.title}</h3><p>{movie.year > 0 ? `${movie.year} · ` : ''}{formatRuntime(movie)}</p>
                      <button onClick={() => playMovie(movie)}><Play size={13} fill="currentColor" />{drawerTab === '历史' ? '再次观看' : '立即观看'}</button>
                    </div>
                    <button
                      className="drawer-remove"
                      onClick={() => drawerTab === '收藏' ? toggleFavorite(movie.id) : setHistory((current) => current.filter((id) => id !== movie.id))}
                      aria-label={drawerTab === '收藏' ? `移除${movie.title}` : `删除${movie.title}观看记录`}
                    >
                      {drawerTab === '收藏' ? <X size={16} /> : <Trash2 size={16} />}
                    </button>
                  </article>
                ))
              )}
            </div>
            {drawerTab === '历史' && history.length > 0 && <button className="clear-history" onClick={() => setHistory([])}><Trash2 size={15} />清空观看记录</button>}
            <div className="drawer-note"><ShieldCheck size={15} />数据仅保存在当前浏览器中</div>
          </aside>
        </div>
      )}

      {infoOpen && (
        <div className="modal-backdrop" onClick={(event) => closeOnBackdrop(event, () => setInfoOpen(false))}>
          <section className="info-modal" role="dialog" aria-modal="true" aria-label="片源与版权说明">
            <button className="modal-close" onClick={() => setInfoOpen(false)} aria-label="关闭版权说明"><X size={20} /></button>
            <span className="info-icon"><Info size={27} /></span>
            <span className="section-kicker">CONTENT & COPYRIGHT</span>
            <h2>好故事，值得被尊重。</h2>
            <p>片库内容来自公共领域与开放授权的影片目录（Wikimedia Commons 等），由版权方开放提供，可自由观看。所有影片均需联网加载。</p>
            <div className="info-rules">
              <div><Check size={17} /><span><strong>会接入</strong>公共版权、开放授权、片方直接授权，以及官方免费或广告支持的内容。</span></div>
              <div><X size={17} /><span><strong>不提供</strong>未经授权的搬运与盗链，也不提供 VIP、付费墙或 DRM 破解。</span></div>
            </div>
            <p className="info-small">页面中的艺术封面为原创生成视觉，仅用于产品界面演示。正式运营前，仍需逐一核验影片授权区域、期限和播放权利。</p>
            <button className="primary-button" onClick={() => setInfoOpen(false)}>我知道了<ArrowRight size={17} /></button>
          </section>
        </div>
      )}

      {toast && <div className="toast" role="status"><Check size={17} />{toast}</div>}
    </div>
  )
}
