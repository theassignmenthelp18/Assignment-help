import {
  FaBullhorn,
  FaCalculator,
  FaBriefcase,
  FaChartLine,
  FaBalanceScale,
  FaUsers,
  FaLaptopCode,
  FaTheaterMasks,
  FaCogs,
  FaPlane,
  FaLandmark,
  FaGlobeEurope,
  FaMicrochip,
  FaUserTie,
  FaDatabase,
  FaUserNurse,
  FaScroll,
  FaCoins,
  FaPiggyBank,
  FaGraduationCap,
  FaBrain,
  FaChartBar,
  FaUniversity,
  FaTshirt,
  FaFlask,
  FaBookOpen,
  FaDna,
  FaCode,
  FaUserGraduate,
} from 'react-icons/fa';
import { SectionHeading, PhotoBadge } from './common.jsx';
import Marquee from './Marquee.jsx';
import { Link } from '../lib/navigation.jsx';

import { slugify } from '../lib/format.js';

const subjects = [
  ['Marketing', FaBullhorn],
  ['Accounting', FaCalculator],
  ['Management', FaBriefcase],
  ['Business', FaChartLine],
  ['Law', FaBalanceScale],
  ['CRM', FaUsers],
  ['Information Technology', FaLaptopCode],
  ['Culture', FaTheaterMasks],
  ['Operation Management', FaCogs],
  ['Travel & Tourism', FaPlane],
  ['Political Science', FaLandmark],
  ['Business Environment', FaGlobeEurope],
  ['Computer Architecture', FaMicrochip],
  ['HR', FaUserTie],
  ['Database', FaDatabase],
  ['Nursing', FaUserNurse],
  ['History', FaScroll],
  ['Economics', FaCoins],
  ['Finance', FaPiggyBank],
  ['MBA', FaGraduationCap],
  ['Psychology', FaBrain],
  ['Statistics', FaChartBar],
  ['Public Economics', FaUniversity],
  ['Fashion', FaTshirt],
  ['Science', FaFlask],
  ['English', FaBookOpen],
  ['Biology', FaDna],
  ['Computer Science', FaCode],
];

// Split the subjects into three columns for the vertical sliders.
const columns = [0, 1, 2].map((c) => subjects.filter((_, i) => i % 3 === c));

// Subject pages, as linked from the original homepage; the rest follow /<subject>-assignment-help.
const SUBJECT_PATHS = {
  Law: '/law-assignment-writing-help',
  CRM: '/relationship-management-assignment-help',
  'Information Technology': '/it-assignment-help',
  'Operation Management': '/operation-management-assignment-writing',
  'Travel & Tourism': '/travel-tourism-assignment-help',
  'Business Environment': '/business-environment-assignment',
  HR: '/hr-assignment-help',
  History: '/history-assignment-writing',
};
const subjectPath = (name) => SUBJECT_PATHS[name] || `/${slugify(name)}-assignment-help`;

function SubjectBox({ name, Icon }) {
  return (
    <Link to={subjectPath(name)} className="subject-box">
      <span className="subject-icon">
        <Icon />
      </span>
      {name}
    </Link>
  );
}

export default function Modules() {
  return (
    <section className="section modules" id="subjects">
      <div className="container">
        <SectionHeading
          title="Modules Covered By Our Expert Writers"
          subtitle="We Provide Top-Class Assistance in the Following Modules"
        />

        <div className="modules-grid">
          <div className="modules-photo reveal">
            <img
              src="/images/college-student.webp"
              alt="Student studying with books in a library"
              width="800"
              height="533"
              loading="lazy"
              decoding="async"
            />
            <PhotoBadge icon={FaBookOpen} pos="tl">
              100+ Subjects
            </PhotoBadge>
            <PhotoBadge icon={FaUserGraduate} pos="bl">
              4500+ Experts
            </PhotoBadge>
          </div>

          {/* Desktop: three vertical sliders moving in alternate directions */}
          <div className="modules-columns">
            {columns.map((col, i) => (
              <Marquee key={i} vertical reverse={i === 1} speed={28 + i * 4}>
                {col.map(([name, Icon]) => (
                  <SubjectBox key={name} name={name} Icon={Icon} />
                ))}
              </Marquee>
            ))}
          </div>
        </div>

        {/* Mobile: horizontal sliders */}
        <div className="modules-rows">
          {columns.map((col, i) => (
            <Marquee key={i} reverse={i === 1} speed={26 + i * 4}>
              {col.map(([name, Icon]) => (
                <SubjectBox key={name} name={name} Icon={Icon} />
              ))}
            </Marquee>
          ))}
        </div>

        <div className="center">
          <Link to="/order" className="btn btn-accent">
            Get your Assignments Done!
          </Link>
        </div>
      </div>
    </section>
  );
}
