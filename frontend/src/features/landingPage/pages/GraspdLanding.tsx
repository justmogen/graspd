import Nav from '../layout/Nav';
import Hero from '../sections/Hero';
import HowItWorks from '../sections/HowItWorks';
import Features from '../sections/Features';
import Roadmap from '../sections/Roadmap';
import Journey from '../sections/Journey';
import Proof from '../sections/Proof';
import FinalCTA from '../sections/FinalCTA';
import Contact from '../sections/Contact';
import Footer from '../layout/Footer';

export default function GraspdLanding() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-btn focus:shadow-primary focus:ring-2 focus:ring-ring"
      >
        Skip to main content
      </a>
      <Nav />
      <main id="main-content">
        <Hero />
        <HowItWorks />
        <Features />
        <Roadmap />
        <Journey />
        <Proof />
        <FinalCTA />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
