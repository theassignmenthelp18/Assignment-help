import { useOutletContext } from 'react-router-dom';
import Hero from '../components/Hero.jsx';
import WhyChoose from '../components/WhyChoose.jsx';
import Stats from '../components/Stats.jsx';
import Modules from '../components/Modules.jsx';
import Services from '../components/Services.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import Guarantees from '../components/Guarantees.jsx';
import Tools from '../components/Tools.jsx';
import Samples from '../components/Samples.jsx';
import Testimonials from '../components/Testimonials.jsx';
import Blogs from '../components/Blogs.jsx';
import Faq from '../components/Faq.jsx';
import JoinBand from '../components/JoinBand.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function HomePage() {
  const { openOffer } = useOutletContext();
  usePageTitle(null);
  return (
    <div className="home-v2">
      <Hero onMoreDiscounts={openOffer} />
      <HowItWorks />
      <Services />
      <WhyChoose onGetDeal={openOffer} />
      <Guarantees />
      <Tools />
      <Samples />
      <Modules />
      <Stats />
      <Testimonials />
      <Blogs />
      <Faq />
      <JoinBand />
    </div>
  );
}
