import About from "@/components/About";
import Contact from "@/components/Contact";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import Numbers from "@/components/Numbers";
import Projects from "@/components/Projects";
import Questions from "@/components/Questions";
import Research from "@/components/Research";
import Skills from "@/components/Skills";
import Videos from "@/components/Videos";
import Writing from "@/components/Writing";
import { getGithub } from "@/lib/github";
import { getPosts } from "@/lib/hashnode";
import { getOffcutsPosts } from "@/lib/offcuts";
import { getVideos } from "@/lib/youtube";

// Rebuild this page in the background at most once an hour, so new repos and
// blog posts show up without a redeploy.
export const revalidate = 3600;

export default async function Home() {
  const [github, hashnode, offcuts, youtube] = await Promise.all([
    getGithub(),
    getPosts(),
    getOffcutsPosts(),
    getVideos(),
  ]);
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Marquee />
        <About />
        <Numbers
          repoCount={github.repoCount}
          postCount={hashnode.postCount + offcuts.postCount}
          videoCount={youtube.videoCount}
          views={youtube.views}
          videosCapped={youtube.capped}
        />
        <Experience />
        <Research />
        <Skills />
        <Projects projects={github.projects} repoCount={github.repoCount} live={github.live} />
        <Writing offcutsPosts={offcuts.posts} hashnodePosts={hashnode.posts} />
        <Videos videos={youtube.videos} subscribers={youtube.subscribers} />
        <Contact />
        <Questions />
      </main>
      <Footer />
    </>
  );
}
