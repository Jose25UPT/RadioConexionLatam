import Hero from '../components/home/Hero';
import NewsTicker from '../components/home/NewsTicker';
import VideoLibrary from '../components/home/VideoLibrary';
import WrittenAnalyses from '../components/home/WrittenAnalyses';
import Recommendations from '../components/home/Recommendations';
import NewsSection from '../components/home/NewsSection';
import Newsletter from '../components/home/Newsletter';
import SocialMedia from '../components/home/SocialMedia';

/** Portada: video, biblioteca, análisis, guías, noticias y comunidad. */
export default function Home() {
  return (
    <>
      <Hero />
      <NewsTicker />
      <VideoLibrary />
      <WrittenAnalyses />
      <Recommendations />
      <NewsSection />
      <Newsletter />
      <SocialMedia />
    </>
  );
}
