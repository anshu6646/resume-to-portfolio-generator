import { forwardRef } from 'react';
import { getSections } from '../../utils/sections.js';
import About from './About.jsx';
import Achievements from './Achievements.jsx';
import Contact from './Contact.jsx';
import Education from './Education.jsx';
import Experience from './Experience.jsx';
import Hero from './Hero.jsx';
import Navbar from './Navbar.jsx';
import Projects from './Projects.jsx';
import Skills from './Skills.jsx';

/**
 * The generated portfolio website. Pure output of the resume data: no
 * state and no event handlers, so it can be saved as a static HTML file.
 */
const Portfolio = forwardRef(function Portfolio({ resume }, ref) {
  const sections = getSections(resume);

  const render = (section, index) => {
    const muted = index % 2 === 1; // alternate white / grey backgrounds
    switch (section.id) {
      case 'about':
        return <About key="about" about={resume.about} muted={muted} />;
      case 'experience':
        return <Experience key="experience" items={resume.experience} muted={muted} />;
      case 'projects':
        return <Projects key="projects" items={resume.projects} muted={muted} />;
      case 'skills':
        return <Skills key="skills" groups={resume.skills} muted={muted} />;
      case 'education':
        return <Education key="education" items={resume.education} muted={muted} />;
      case 'achievements':
        return (
          <Achievements
            key="achievements"
            title={section.label}
            certifications={resume.certifications}
            achievements={resume.achievements}
            muted={muted}
          />
        );
      case 'contact':
        return <Contact key="contact" contact={resume.contact} />;
      default:
        return null;
    }
  };

  return (
    <div ref={ref} className="min-h-screen bg-white font-sans text-slate-900 antialiased">
      <Navbar name={resume.name} sections={sections} />
      <main>
        <Hero resume={resume} firstSectionId={sections.find((s) => s.id !== 'contact')?.id} />
        {sections.map(render)}
      </main>
      <footer className="border-t border-white/10 bg-slate-950 py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {resume.name ?? ''} · Built with Resume to Portfolio
      </footer>
    </div>
  );
});

export default Portfolio;
