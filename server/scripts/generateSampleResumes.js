/**
 * Generates synthetic resumes (fake people, fake data) in ../sample-resumes
 * for testing and demos. Run with: npm run samples
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../sample-resumes');
fs.mkdirSync(outDir, { recursive: true });

function writeResume(fileName, { name, headline, contact, sections }) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  doc.pipe(fs.createWriteStream(path.join(outDir, fileName)));

  doc.font('Helvetica-Bold').fontSize(22).text(name);
  if (headline) doc.font('Helvetica').fontSize(12).fillColor('#444').text(headline);
  doc.fontSize(9.5).fillColor('#222');
  writeLinked(doc, contact);

  for (const [title, blocks] of sections) {
    doc.moveDown(0.8).font('Helvetica-Bold').fontSize(12).fillColor('#1d4ed8').text(title.toUpperCase());
    doc.fillColor('#222').fontSize(10);
    for (const block of blocks) {
      if (block.head && block.links) writeLinked(doc.font('Helvetica-Bold'), [block.head, ...block.links]);
      else if (block.head) doc.font('Helvetica-Bold').text(block.head);
      if (block.sub) doc.font('Helvetica-Oblique').text(block.sub);
      doc.font('Helvetica');
      for (const line of block.lines ?? []) doc.text(line);
      for (const b of block.bullets ?? []) doc.text(`•  ${b}`, { indent: 8 });
      doc.moveDown(0.3);
    }
  }
  doc.end();
}

/**
 * Writes items on one line separated by " | ". An item can be plain text or
 * { text, url }: a clickable word whose URL is NOT printed (as in most real resumes).
 */
function writeLinked(doc, items) {
  items.forEach((item, i) => {
    const last = i === items.length - 1;
    const text = typeof item === 'string' ? item : item.text;
    const url = typeof item === 'string' ? null : item.url;
    doc.fillColor(url ? '#1d4ed8' : '#222').text(text, { link: url, underline: Boolean(url), continued: !last });
    if (!last) doc.fillColor('#222').text('  |  ', { link: null, underline: false, continued: true });
  });
  doc.fillColor('#222');
}

writeResume('alex-sharma-fullstack.pdf', {
  name: 'Alex Sharma',
  headline: 'Full Stack Developer',
  contact: ['alex.sharma@example.com', '+91 98765 43210', 'Bengaluru, India', 'linkedin.com/in/alex-sharma-demo', 'github.com/alexsharma-demo'],
  sections: [
    ['Summary', [{ lines: ['Full stack developer with 3 years of experience building web applications with React, Node.js and PostgreSQL. Enjoys turning complex workflows into simple, fast interfaces.'] }]],
    ['Experience', [
      {
        head: 'Software Engineer | Nimbus Analytics',
        sub: 'Jul 2023 - Present',
        bullets: [
          'Built a real-time analytics dashboard in React and D3 used by 40+ enterprise clients.',
          'Designed REST APIs in Node.js and Express, cutting average response time by 35%.',
          'Led migration of reporting jobs from cron scripts to a queue-based worker system.',
        ],
      },
      {
        head: 'Software Engineering Intern | BrightPath Labs',
        sub: 'Jan 2023 - Jun 2023',
        bullets: [
          'Developed internal admin tools with React and Firebase.',
          'Wrote integration tests that raised API test coverage from 40% to 75%.',
        ],
      },
    ]],
    ['Projects', [
      {
        head: 'Analytics Dashboard | React, D3.js, Node.js',
        bullets: ['Interactive dashboard that visualises sales data with drill-down charts and CSV export.'],
      },
      {
        head: 'Career Platform | Next.js, PostgreSQL, Prisma',
        bullets: ['Job board connecting students with internships, with resume upload and application tracking.', 'github.com/alexsharma-demo/career-platform'],
      },
    ]],
    ['Technical Skills', [{
      lines: [
        'Languages: JavaScript, TypeScript, Python, SQL',
        'Frameworks: React, Node.js, Express, Next.js',
        'Tools: Git, Docker, PostgreSQL, AWS',
      ],
    }]],
    ['Education', [{
      head: 'Indian Institute of Information Technology, Kota',
      lines: ['B.Tech in Computer Science and Engineering', '2019 - 2023 | CGPA: 8.6/10'],
    }]],
    ['Certifications', [{ bullets: ['AWS Certified Cloud Practitioner - Amazon Web Services, 2024', 'Meta Front-End Developer Certificate - Coursera, 2022'] }]],
    ['Achievements', [{ bullets: ['Winner, Smart India Hackathon 2022 (software edition).', 'Top 5% in Google Kick Start Round C 2021.'] }]],
  ],
});

writeResume('priya-verma-fresher.pdf', {
  name: 'PRIYA VERMA',
  headline: 'Aspiring Data Analyst',
  contact: ['priya.verma.demo@example.com', '+91 91234 56789', 'Jaipur, Rajasthan'],
  sections: [
    ['Education', [
      { head: 'Malaviya Demo University', lines: ['B.Sc in Statistics', '2022 - 2025 | Percentage: 82%'] },
      { head: 'Sunrise Public School', lines: ['Class XII (CBSE)', '2022 | 91%'] },
    ]],
    ['Skills', [{ lines: ['Python, Pandas, SQL, Excel, Power BI, Tableau'] }]],
    ['Projects', [
      { head: 'Retail Sales Analysis (Python, Pandas)', bullets: ['Cleaned and analysed 2 years of store sales data to find seasonal trends.'] },
      { head: 'COVID-19 Dashboard | Power BI', bullets: ['Built an interactive dashboard of state-wise case trends from public data.'] },
    ]],
  ],
});

// Like many real resumes: no summary, and links hidden behind words such as "GitHub" and "Live".
writeResume('rohan-mehta-mern.pdf', {
  name: 'Rohan Mehta',
  headline: 'MERN Stack Developer',
  contact: [
    'rohan.mehta.demo@example.com',
    '+91 99887 76655',
    'Pune, India',
    { text: 'LinkedIn', url: 'https://www.linkedin.com/in/rohan-mehta-demo' },
    { text: 'GitHub', url: 'https://github.com/rohanmehta-demo' },
  ],
  sections: [
    ['Experience', [{
      head: 'Full Stack Developer Intern | Orbit EdTech',
      sub: 'Jan 2025 - Jun 2025',
      bullets: [
        'Built role-based dashboards in React for 500+ students and teachers.',
        'Developed REST APIs in Node.js and Express with JWT authentication.',
      ],
    }]],
    ['Projects', [
      {
        head: 'QuickChat - Real-Time Chat App',
        links: [
          { text: 'Live', url: 'https://quickchat-demo.vercel.app' },
          { text: 'GitHub', url: 'https://github.com/rohanmehta-demo/quickchat' },
        ],
        bullets: ['Real-time chat app with React, Node.js, Express and Socket.IO, with message history stored in MongoDB.'],
      },
      {
        head: 'PrepMate - Interview Practice',
        links: [{ text: 'GitHub', url: 'https://github.com/rohanmehta-demo/prepmate' }],
        bullets: ['Platform that generates mock interview questions from a job description using the Gemini API.'],
      },
    ]],
    ['Skills', [{ lines: ['Languages: JavaScript, TypeScript, C++', 'Web: React, Node.js, Express, MongoDB, Tailwind CSS'] }]],
    ['Education', [{ head: 'Demo Institute of Technology, Pune', lines: ['B.Tech in Information Technology', '2022 - 2026 | CGPA: 8.1/10'] }]],
  ],
});

console.log(`Sample resumes written to ${outDir}`);
