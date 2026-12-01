import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  PDF_DIR,
  countLibraryDocuments,
  createBookmark,
  createDocument,
  getDocumentById,
  updateDocument,
} from './db.ts';

interface SeedBookPage {
  heading: string;
  paragraphs: string[];
}

interface SeedBookSpec {
  id: string;
  title: string;
  author: string;
  category: string;
  description: string;
  filename: string;
  polytechnic?: string;
  education_board?: string;
  institution_type?: string;
  department?: string;
  semester?: string;
  batch?: string;
  is_starred?: number;
  initialBookmarks?: Array<{ page: number; label: string; note: string; color: 'indigo' | 'amber' | 'emerald' | 'rose' }>;
  pages: SeedBookPage[];
}

const SEED_BOOKS: SeedBookSpec[] = [
  {
    id: 'lib-opensource-handbook',
    title: 'Software Engineering Collaboration Handbook',
    author: 'OpenFolio Collective',
    category: 'Technology',
    description: 'A practical engineering field guide covering Git branching workflows, code review etiquette, and sustainable team stewardship.',
    filename: 'open-source-collaboration-handbook.pdf',
    education_board: 'bteb',
    institution_type: 'polytechnic',
    polytechnic: 'Dhaka Polytechnic Institute',
    department: 'Computer Science & Technology',
    semester: '4th Semester',
    batch: '2023-24',
    is_starred: 1,
    initialBookmarks: [
      { page: 1, label: 'Core Collaboration Principles', note: 'Overview of team collaboration and transparency.', color: 'indigo' },
      { page: 3, label: 'Branching & Pull Requests', note: 'Clean commit hygiene and review checklist.', color: 'emerald' },
    ],
    pages: [
      {
        heading: 'Chapter 1: Foundations of Collaborative Software',
        paragraphs: [
          'Collaborative software thrives when source code is cleanly structured, inspectable, and maintainable under clear licensing such as MIT or Apache 2.0.',
          'Transparency reduces duplicated engineering effort across teams and universities. When contributors share bug fixes and architectural improvements upstream, every adopter benefits from shared security audits and long-term reliability.',
          'This handbook outlines practical workflows used by healthy engineering repositories, from clear README documentation and reproducible local setups to respectful issue triage.',
        ],
      },
      {
        heading: 'Chapter 2: Choosing a Software License',
        paragraphs: [
          'The MIT License remains one of the most widely adopted licenses in modern web and developer tooling due to its clarity and minimal restrictions. It grants permission to use, copy, modify, merge, publish, and distribute software provided the copyright notice is preserved.',
          'Apache 2.0 adds an explicit patent grant and notice preservation rules, making it popular for large infrastructure projects and enterprise SDKs.',
          'Always include a top-level LICENSE file and document third-party attributions clearly so downstream builders can ship with confidence.',
        ],
      },
      {
        heading: 'Chapter 3: Git Workflows and Pull Requests',
        paragraphs: [
          'Small, focused pull requests are reviewed faster and introduce fewer regressions than sprawling multi-feature patches. Each commit should tell a coherent story: what changed and why.',
          'Before opening a pull request, run automated type checks, unit tests, and linters locally. Include reproduction steps or before-and-after notes so maintainers can verify behavior in minutes.',
          'Healthy code review focuses on correctness, maintainability, and edge cases rather than personal style preferences. Automated formatters remove bikeshedding from review threads.',
        ],
      },
      {
        heading: 'Chapter 4: Semantic Versioning and Releases',
        paragraphs: [
          'Semantic Versioning (SemVer) communicates compatibility guarantees through MAJOR.MINOR.PATCH version numbers. Increment MAJOR for breaking API changes, MINOR for backward-compatible features, and PATCH for bug fixes.',
          'Maintain a human-readable CHANGELOG summarizing user-facing updates, migration guides, and security advisories for every tagged release.',
        ],
      },
      {
        heading: 'Chapter 5: Community Stewardship & Sustainability',
        paragraphs: [
          'Welcoming documentation—such as CONTRIBUTING.md and well-labeled good first issues—turns passive readers into active contributors.',
          'Clear issue templates, responsive triage, and shared maintainer permissions prevent burnout and keep open-source tools thriving for years.',
        ],
      },
    ],
  },
  {
    id: 'lib-react-ts-architecture',
    title: 'Modern React & TypeScript Architecture',
    author: 'Elena Vance & Open Web Contributors',
    category: 'Engineering',
    description: 'Patterns for scalable React 19 interfaces, strict TypeScript boundaries, predictable state management, and fast browser rendering.',
    filename: 'modern-react-typescript-architecture.pdf',
    education_board: 'bteb',
    institution_type: 'polytechnic',
    polytechnic: 'Chattogram Polytechnic Institute',
    department: 'Computer Science & Technology',
    semester: '5th Semester',
    batch: '2023-24',
    initialBookmarks: [
      { page: 2, label: 'Type-Safe State Boundaries', note: 'Discriminated unions for async loading/error states.', color: 'amber' },
    ],
    pages: [
      {
        heading: 'Chapter 1: Composable Component Design',
        paragraphs: [
          'Well-designed React components separate pure visual presentation from asynchronous data synchronization. When components accept explicit props and emit clear callbacks, they become easy to test and reuse.',
          'Prefer composition over deep configuration objects. Passing focused children or slot props keeps parent layouts flexible without creating brittle boolean prop explosions.',
        ],
      },
      {
        heading: 'Chapter 2: Discriminated Unions in TypeScript',
        paragraphs: [
          'Represent mutually exclusive UI states—such as idle, loading, error, and ready—using discriminated unions rather than independent boolean flags. Impossible states become unrepresentable at compile time.',
          'Strict type checking across API boundaries ensures server payloads and client components remain synchronized as features evolve.',
        ],
      },
      {
        heading: 'Chapter 3: Rendering Performance & Canvas Workloads',
        paragraphs: [
          'Document viewers, data grids, and real-time editors must keep the main thread responsive. Offload heavy parsing or rendering to Web Workers whenever possible, as Mozilla PDF.js does with its dedicated worker thread.',
          'Cancel superseded async render tasks promptly when users zoom rapidly or jump between pages so stale canvases never overwrite active views.',
        ],
      },
      {
        heading: 'Chapter 4: Accessible Keyboard-First Interfaces',
        paragraphs: [
          'Productivity software feels effortless when every frequent action—turning pages, zooming, toggling bookmarks, and searching—is reachable via keyboard shortcuts as well as accessible buttons.',
          'Use semantic landmarks, visible focus rings, and tabular numerals for counters so interfaces remain steady and legible across light and dark themes.',
        ],
      },
    ],
  },
  {
    id: 'lib-sql-craft',
    title: 'Principles of Relational Database & SQL Craft',
    author: 'Marcus Lin',
    category: 'Engineering',
    description: 'Essential guide to relational modeling, foreign key integrity, B-tree indexing, parameterized queries, and schema migrations.',
    filename: 'principles-of-sql-craft.pdf',
    education_board: 'bteb',
    institution_type: 'polytechnic',
    polytechnic: 'Rajshahi Polytechnic Institute',
    department: 'Computer Science & Technology',
    semester: '4th Semester',
    batch: '2023-24',
    pages: [
      {
        heading: 'Chapter 1: Relational Modeling & Normalization',
        paragraphs: [
          'Relational databases organize information into structured tables connected by primary and foreign keys. Storing documents, bookmarks, and annotations in normalized tables eliminates duplicate state and preserves referential integrity.',
          'Using ON DELETE CASCADE constraints ensures that removing a parent document cleanly removes orphaned page bookmarks without leaving dangling records.',
        ],
      },
      {
        heading: 'Chapter 2: Indexing for Low-Latency Reads',
        paragraphs: [
          'Composite B-tree indexes such as (document_id, page_number) allow the database engine to retrieve sorted bookmarks for any open document in microseconds without scanning unrelated rows.',
          'Measure query plans carefully before adding indexes: every additional index accelerates reads while adding modest overhead on inserts and updates.',
        ],
      },
      {
        heading: 'Chapter 3: Parameterized Queries & Security',
        paragraphs: [
          'Never concatenate user input into SQL strings. Prepared statements with bound parameters separate query structure from data values, neutralizing SQL injection completely.',
          'Keep database connections and credentials strictly on the backend server behind validated REST endpoints.',
        ],
      },
      {
        heading: 'Chapter 4: Portable SQL Schemas Across Engines',
        paragraphs: [
          'Standard ANSI SQL types and explicit foreign key definitions make schemas easy to port between embedded SQLite for local single-node development and MySQL or PostgreSQL in production clusters.',
        ],
      },
    ],
  },
  {
    id: 'lib-alice-wonderland',
    title: "Alice's Adventures in Wonderland (Classic Edition)",
    author: 'Lewis Carroll (Public Domain)',
    category: 'Literature',
    description: 'Public domain literary classic formatted for distraction-free reading, font scaling tests, and personal reading bookmarks.',
    filename: 'alice-adventures-in-wonderland.pdf',
    is_starred: 1,
    initialBookmarks: [
      { page: 1, label: 'Down the Rabbit-Hole', note: 'Opening scene by the riverbank.', color: 'rose' },
    ],
    pages: [
      {
        heading: 'Chapter I: Down the Rabbit-Hole',
        paragraphs: [
          'Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, "and what is the use of a book," thought Alice "without pictures or conversations?"',
          'So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.',
          'There was nothing so very remarkable in that; nor did Alice think it so very much out of the way to hear the Rabbit say to itself, "Oh dear! Oh dear! I shall be late!" when suddenly the Rabbit actually took a watch out of its waistcoat-pocket, and looked at it, and then hurried on.',
        ],
      },
      {
        heading: 'The Fall Through the Earth',
        paragraphs: [
          'In another moment down went Alice after it, never once considering how in the world she was to get out again. The rabbit-hole went straight on like a tunnel for some way, and then dipped suddenly down, so suddenly that Alice had not a moment to think about stopping herself before she found herself falling down a very deep well.',
          'Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. First, she tried to look down and make out what she was coming to, but it was too dark to see anything; then she looked at the sides of the well, and noticed that they were filled with cupboards and book-shelves.',
        ],
      },
      {
        heading: 'The Hall of Doors',
        paragraphs: [
          'Suddenly, thump! thump! down she came upon a heap of sticks and dry leaves, and the fall was over. Alice was not a bit hurt, and she jumped up on to her feet in a moment: she looked up, but it was all dark overhead; before her was another long passage, and the White Rabbit was still in sight, hurrying down it.',
          'There was not a moment to be lost: away went Alice like the wind, and was just in time to hear it say, as it turned a corner, "Oh my ears and whiskers, how late it is getting!" She was close behind it when she turned the corner, but the Rabbit was no longer to be seen: she found herself in a long, low hall, which was lit up by a row of lamps hanging from the roof.',
        ],
      },
      {
        heading: 'The Little Golden Key',
        paragraphs: [
          'There were doors all round the hall, but they were all locked; and when Alice had been all the way down one side and up the other, trying every door, she walked sadly down the middle, wondering how she was ever to get out again.',
          'Suddenly she came upon a little three-legged table, all made of solid glass; there was nothing on it except a tiny golden key, and Alice\'s first thought was that it might belong to one of the doors of the hall; but, alas! either the locks were too large, or the key was too small, but at any rate it would not open any of them.',
        ],
      },
    ],
  },
  {
    id: 'lib-scientific-computing',
    title: 'Foundations of Scientific Computing & AI Systems',
    author: 'Dr. Arishta Sen',
    category: 'Science',
    description: 'Concise primer on vector spaces, numerical stability, information theory, and practical retrieval over long documents.',
    filename: 'scientific-computing-ai-systems.pdf',
    education_board: 'bteb',
    institution_type: 'polytechnic',
    polytechnic: 'Khulna Polytechnic Institute',
    department: 'Electrical Technology',
    semester: '3rd Semester',
    batch: '2024-25',
    pages: [
      {
        heading: '1. Vectors, Matrices, and Document Representations',
        paragraphs: [
          'Modern scientific computing relies on linear algebra to express high-dimensional relationships compactly. Text passages, acoustic signals, and physical simulations all map naturally into vector spaces where geometric proximity reflects semantic or physical similarity.',
          'Numerical stability matters as much as algorithmic complexity: floating-point rounding errors can accumulate rapidly across iterative solvers unless operations are carefully scaled and normalized.',
        ],
      },
      {
        heading: '2. Information Theory & Compression',
        paragraphs: [
          'Claude Shannon formalized entropy as the fundamental lower bound on lossless data compression. Predictable sequences carry lower surprise and require fewer bits to encode, while dense technical prose carries higher information density per token.',
          'Effective document summarization distills high-entropy sections into structured takeaways without losing key quantitative claims or page citations.',
        ],
      },
      {
        heading: '3. Grounded Document Intelligence',
        paragraphs: [
          'When pairing language models with a PDF reader, grounding answers in extracted page text ensures explanations stay faithful to the author\'s actual definitions and figures.',
          'Citing explicit page numbers transforms an AI chat assistant into a rapid navigation engine, helping readers verify claims directly against the primary source.',
        ],
      },
    ],
  },
];

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function generatePdfFile(spec: SeedBookSpec, outPath: string): Promise<{ size: number; pageCount: number }> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(spec.title);
  pdfDoc.setAuthor(spec.author);
  pdfDoc.setSubject(spec.description);
  pdfDoc.setCreator('OpenFolio Open-Source Publisher');

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontSerifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 64;

  // Cover page
  const cover = pdfDoc.addPage([pageWidth, pageHeight]);
  cover.drawRectangle({
    x: 0,
    y: pageHeight - 16,
    width: pageWidth,
    height: 16,
    color: rgb(0.145, 0.388, 0.922),
  });
  cover.drawText('OPENFOLIO PUBLIC LIBRARY', {
    x: marginX,
    y: pageHeight - 90,
    size: 10,
    font: fontBold,
    color: rgb(0.145, 0.388, 0.922),
  });
  cover.drawText(spec.category.toUpperCase(), {
    x: marginX,
    y: pageHeight - 110,
    size: 10,
    font: fontRegular,
    color: rgb(0.39, 0.45, 0.55),
  });

  const titleLines = wrapText(spec.title, 34);
  let titleY = pageHeight - 210;
  for (const line of titleLines) {
    cover.drawText(line, {
      x: marginX,
      y: titleY,
      size: 26,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });
    titleY -= 34;
  }

  cover.drawText(`By ${spec.author}`, {
    x: marginX,
    y: titleY - 16,
    size: 13,
    font: fontSerifItalic,
    color: rgb(0.28, 0.33, 0.41),
  });

  cover.drawLine({
    start: { x: marginX, y: titleY - 44 },
    end: { x: pageWidth - marginX, y: titleY - 44 },
    thickness: 1,
    color: rgb(0.88, 0.91, 0.94),
  });

  const descLines = wrapText(spec.description, 68);
  let descY = titleY - 76;
  for (const line of descLines) {
    cover.drawText(line, {
      x: marginX,
      y: descY,
      size: 12,
      font: fontSerif,
      color: rgb(0.2, 0.25, 0.33),
    });
    descY -= 19;
  }

  cover.drawText('Free Open-Source Edition · OpenFolio Reader', {
    x: marginX,
    y: 56,
    size: 9,
    font: fontRegular,
    color: rgb(0.45, 0.5, 0.58),
  });

  // Content pages
  spec.pages.forEach((section, index) => {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    const pageNum = index + 2;

    // Header rule
    page.drawText(spec.title, {
      x: marginX,
      y: pageHeight - 48,
      size: 9,
      font: fontRegular,
      color: rgb(0.45, 0.5, 0.58),
    });
    page.drawLine({
      start: { x: marginX, y: pageHeight - 58 },
      end: { x: pageWidth - marginX, y: pageHeight - 58 },
      thickness: 0.75,
      color: rgb(0.89, 0.91, 0.94),
    });

    let cursorY = pageHeight - 104;

    const headingLines = wrapText(section.heading, 46);
    for (const hLine of headingLines) {
      page.drawText(hLine, {
        x: marginX,
        y: cursorY,
        size: 17,
        font: fontBold,
        color: rgb(0.06, 0.09, 0.16),
      });
      cursorY -= 24;
    }

    cursorY -= 14;

    for (const para of section.paragraphs) {
      const lines = wrapText(para, 72);
      for (const line of lines) {
        if (cursorY < 80) break;
        page.drawText(line, {
          x: marginX,
          y: cursorY,
          size: 11.5,
          font: fontSerif,
          color: rgb(0.12, 0.16, 0.23),
        });
        cursorY -= 18;
      }
      cursorY -= 12;
    }

    // Footer page number
    page.drawText(`Page ${pageNum} of ${spec.pages.length + 1}`, {
      x: pageWidth - marginX - 65,
      y: 44,
      size: 9,
      font: fontRegular,
      color: rgb(0.45, 0.5, 0.58),
    });
  });

  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(outPath, pdfBytes);

  return {
    size: pdfBytes.byteLength,
    pageCount: pdfDoc.getPageCount(),
  };
}

export async function ensureSeedLibrary(): Promise<void> {
  const existingCount = countLibraryDocuments();
  if (existingCount > 0) {
    for (const book of SEED_BOOKS) {
      const existing = getDocumentById(book.id);
      if (
        existing &&
        (!existing.semester || !existing.education_board) &&
        (book.education_board || book.institution_type || book.polytechnic || book.department || book.semester || book.batch)
      ) {
        updateDocument(book.id, {
          education_board: existing.education_board || book.education_board || '',
          institution_type: existing.institution_type || book.institution_type || '',
          polytechnic: existing.polytechnic || book.polytechnic || '',
          department: existing.department || book.department || '',
          semester: existing.semester || book.semester || '',
          batch: existing.batch || book.batch || '',
        });
      }
    }
    return;
  }

  for (const book of SEED_BOOKS) {
    const outPath = path.resolve(PDF_DIR, book.filename);
    const { size, pageCount } = await generatePdfFile(book, outPath);

    createDocument({
      id: book.id,
      title: book.title,
      author: book.author,
      category: book.category,
      description: book.description,
      filename: book.filename,
      file_size: size,
      page_count: pageCount,
      source_type: 'library',
      is_starred: book.is_starred ?? 0,
      owner_role: 'system',
      visibility: 'public',
      approval_status: 'approved',
      education_board: book.education_board ?? '',
      institution_type: book.institution_type ?? '',
      polytechnic: book.polytechnic ?? '',
      department: book.department ?? '',
      semester: book.semester ?? '',
      batch: book.batch ?? '',
    });

    if (book.initialBookmarks) {
      for (const bm of book.initialBookmarks) {
        createBookmark({
          id: crypto.randomUUID(),
          document_id: book.id,
          page_number: bm.page,
          label: bm.label,
          note: bm.note,
          color: bm.color,
        });
      }
    }
  }
}
