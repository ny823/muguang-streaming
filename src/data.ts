import { importedMovies } from './catalog'

export type ContentType = '电影' | '电视剧' | '动画'

export interface Episode {
  id: string
  title: string
  video: string
  playbackLabel: string
}

export interface Movie {
  id: string
  title: string
  originalTitle: string
  tagline: string
  description: string
  year: number
  duration: number
  country: string
  language: string
  genres: string[]
  type: ContentType
  poster: string
  posterMedium: string
  posterMobile: string
  posterThumbnail: string
  video?: string
  playbackLabel?: string
  episodes?: Episode[]
  source: string
  license: string
  accent: string
}

export const curatedMovies: Movie[] = [
  {
    id: 'sintel',
    title: '辛特尔',
    originalTitle: 'Sintel',
    tagline: '跨越冰雪，只为再次遇见你。',
    description: '一位年轻的旅人，为寻找曾被自己救助的小龙踏上危险旅程。关于羁绊、成长与放手的一则奇幻寓言。',
    year: 2010,
    duration: 14,
    country: '荷兰',
    language: '英语',
    genres: ['奇幻', '冒险', '短片'],
    type: '动画',
    poster: '/posters/sintel-v1.webp',
    posterMedium: '/posters/sintel-960.webp',
    posterMobile: '/posters/sintel-640.webp',
    posterThumbnail: '/posters/sintel-320.webp',
    video: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    playbackLabel: '官方预告片 · 52 秒',
    source: 'Blender 基金会 / W3C',
    license: '开放授权影片',
    accent: '#d9b890',
  },
  {
    id: 'big-buck-bunny',
    title: '大雄兔',
    originalTitle: 'Big Buck Bunny',
    tagline: '森林很大，恶作剧总有办法。',
    description: '一只心地善良的大兔子，用一连串巧妙又幽默的方式，回应森林里三只爱捣蛋的小动物。',
    year: 2008,
    duration: 10,
    country: '荷兰',
    language: '无对白',
    genres: ['喜剧', '家庭', '短片'],
    type: '动画',
    poster: '/posters/big-buck-bunny-v1.webp',
    posterMedium: '/posters/big-buck-bunny-960.webp',
    posterMobile: '/posters/big-buck-bunny-640.webp',
    posterThumbnail: '/posters/big-buck-bunny-320.webp',
    video: 'https://media.w3.org/2010/05/bunny/movie.mp4',
    playbackLabel: '完整影片 · MP4',
    source: 'Blender 基金会 / W3C',
    license: '开放授权影片',
    accent: '#cce799',
  },
  {
    id: 'tears-of-steel',
    title: '钢铁之泪',
    originalTitle: 'Tears of Steel',
    tagline: '改写过去，才能拯救未来。',
    description: '在满目疮痍的阿姆斯特丹，一群科学家与战士试图重现一段往事，阻止机器人继续毁灭世界。',
    year: 2012,
    duration: 12,
    country: '荷兰',
    language: '英语',
    genres: ['科幻', '动作', '短片'],
    type: '电影',
    poster: '/posters/tears-of-steel-v1.webp',
    posterMedium: '/posters/tears-of-steel-960.webp',
    posterMobile: '/posters/tears-of-steel-640.webp',
    posterThumbnail: '/posters/tears-of-steel-320.webp',
    video: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
    playbackLabel: '完整影片 · HLS',
    source: 'Blender 基金会 / Unified Streaming',
    license: '开放授权影片',
    accent: '#8dcbd1',
  },
  {
    id: 'elephants-dream',
    title: '大象之梦',
    originalTitle: 'Elephants Dream',
    tagline: '在无限机器里，寻找想象的出口。',
    description: '普罗格与埃莫穿行于无尽的机械世界。一个相信眼前的秩序，一个执意想象另一种可能。',
    year: 2006,
    duration: 11,
    country: '荷兰',
    language: '英语',
    genres: ['科幻', '奇幻', '短片'],
    type: '动画',
    poster: '/posters/elephants-dream-v1.webp',
    posterMedium: '/posters/elephants-dream-960.webp',
    posterMobile: '/posters/elephants-dream-640.webp',
    posterThumbnail: '/posters/elephants-dream-320.webp',
    video: 'https://lachy.id.au/lib/media/elephantsdream/Elephants_Dream-360p-Stereo.webm',
    playbackLabel: '完整影片 · WebM',
    source: 'Blender 基金会 / 开放视频镜像',
    license: '开放授权影片',
    accent: '#d5a768',
  },
]

export const movies: Movie[] = [...curatedMovies, ...importedMovies]
