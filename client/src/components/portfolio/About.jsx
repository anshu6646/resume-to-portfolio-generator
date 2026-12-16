import Section from './Section.jsx';

export default function About({ about, muted }) {
  return (
    <Section id="about" eyebrow="About" title="About me" muted={muted}>
      <p className="max-w-3xl text-lg leading-relaxed text-slate-600">{about}</p>
    </Section>
  );
}
