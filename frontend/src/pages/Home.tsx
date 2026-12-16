import Hero from '../components/home/Hero';
import NewsTicker from '../components/home/NewsTicker';
import VideoLibrary from '../components/home/VideoLibrary';
import WrittenAnalyses from '../components/home/WrittenAnalyses';
import TopRanking from '../components/home/TopRanking';
import NewsSection from '../components/home/NewsSection';
import Newsletter from '../components/home/Newsletter';
import SocialMedia from '../components/home/SocialMedia';

/** Portada: video, biblioteca, análisis, ranking, noticias y comunidad. */
export default function Home() {
  return (
    <>
      <Hero />
      <NewsTicker />
      <VideoLibrary />
      <WrittenAnalyses />
      <TopRanking />
      <NewsSection />
      <Newsletter />
      <SocialMedia />
    </>
  );
}
