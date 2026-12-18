/*
 * The resume, as shown at /resume. The page is the same document as
 * public/resume.pdf, so this file holds the PDF's content and nothing else:
 * the same sections, entries, links and wording, in the same order. The PDF is
 * built from resume/main_resume.tex. Change all three together; AGENTS.md
 * says how.
 *
 * Only the punctuation the PDF uses to set parts of a line apart (the "|"
 * between contact details, the "—" and "|" after a project's title, the ":"
 * after a skill group) is left out, because the page's layout does that job.
 */

/** A contact detail: plain text, or text that links somewhere. */
export type ContactItem = string | { text: string; href: string };

export type ResumeEntry = {
  title: string;
  // The title links here, when the PDF's does.
  href?: string;
  // What the thing is: a degree, a project's descriptor, an organization.
  subtitle: string;
  // Short facts set beside the title, one per line: dates, a place, a stack.
  notes: string[];
  bullets?: string[];
};

export type SkillGroup = { label: string; skills: string[] };

export type ResumeSection = { title: string } & (
  | { kind: "entries"; entries: ResumeEntry[] }
  | { kind: "skills"; groups: SkillGroup[] }
);

export type Resume = {
  name: string;
  contact: ContactItem[];
  sections: ResumeSection[];
};

export const resume: Resume = {
  name: "Adham Aly",
  contact: [
    "Oakville, ON",
    { text: "adham.alysaleh@gmail.com", href: "mailto:adham.alysaleh@gmail.com" },
    {
      text: "linkedin.com/in/adhamalysaleh",
      href: "https://www.linkedin.com/in/adhamalysaleh/",
    },
    { text: "github.com/adham-aly", href: "https://github.com/adham-aly" },
    { text: "adhamaly.com", href: "https://adhamaly.com" },
  ],
  sections: [
    {
      title: "Education",
      kind: "entries",
      entries: [
        {
          title: "University of Toronto",
          subtitle:
            "Honours Bachelor of Computer Science (BCS), Computer Science Specialist (AI Focus)",
          notes: ["Toronto, ON", "Sept. 2026 – 2030 (Expected)"],
        },
      ],
    },
    {
      title: "Technical Skills",
      kind: "skills",
      groups: [
        {
          label: "Languages",
          skills: [
            "C++",
            "C",
            "Python",
            "Rust",
            "Go",
            "Java",
            "C#",
            "TypeScript",
            "SQL",
            "Metal Shading Language",
            "x86 Assembly",
          ],
        },
        {
          label: "Machine Learning",
          skills: [
            "PyTorch",
            "JAX",
            "AWS Neuron and Trainium",
            "model bring-up",
            "optimization",
            "sharding",
            "benchmarking",
          ],
        },
        {
          label: "ML Systems",
          skills: [
            "LLVM",
            "MLIR",
            "XLA",
            "TVM",
            "GPU kernels",
            "parallel programming",
            "computer architecture",
            "profiling",
          ],
        },
        {
          label: "Cloud & Web",
          skills: [
            "AWS",
            "distributed systems",
            "microservices",
            "Docker",
            "monitoring",
            "React",
            "Next.js",
            "PostgreSQL",
            "NoSQL",
          ],
        },
        {
          label: "Robotics",
          skills: [
            "Computer vision",
            "perception",
            "manipulation",
            "motion planning",
            "controls",
            "path planning",
            "autonomous navigation",
          ],
        },
        {
          label: "Engineering",
          skills: [
            "Data structures",
            "algorithms",
            "object-oriented design",
            "debugging",
            "Git",
            "CI/CD",
            "code review",
            "Agile",
            "SDLC",
          ],
        },
        {
          label: "AI Development",
          skills: [
            "Claude Code",
            "Codex",
            "Cursor",
            "MCP",
            "agentic workflows",
            "review and validation of AI-generated code",
          ],
        },
      ],
    },
    {
      title: "Projects",
      kind: "entries",
      entries: [
        {
          title: "LLM Inference Engine",
          subtitle: "Runs Local Models on the GPU",
          notes: ["C++, Metal, Metal Shading Language, GGUF"],
          bullets: [
            "Built an inference engine from scratch in C++ that brings up language models on a Mac’s GPU: it reads a GGUF file, loads the weights, and runs the forward pass through Apple’s Metal API, with no ML framework underneath",
            "Wrote GPU compute kernels in Metal Shading Language for the operations in the forward pass, including matrix multiplication, activations, and softmax, and used the engine to run local models",
            "Now optimizing performance, profiling the forward pass to find and remove bottlenecks",
          ],
        },
        {
          title: "GPT-Style Language Model",
          subtitle: "Text-Generating Transformer",
          notes: ["C++ (No Libraries)"],
          bullets: [
            "Wrote a decoder-only transformer from scratch, coding every part by hand: matrix operations, embeddings, masked self-attention, feed-forward layers, backpropagation, the optimizer, and the training loop",
            "Trained it on text to predict the next token, and generated new text by sampling one token at a time",
          ],
        },
        {
          title: "Human-Like Chess Transformer",
          subtitle: "Trained on Real Games by Rating Band",
          notes: ["C++ (No Libraries), Lichess Data"],
          bullets: [
            "Built and trained a chess-playing transformer from scratch on public Lichess games from specific rating bands, so it learns how people at that level play, mistakes included, instead of weakening a strong engine",
            "Split an open-ended goal, human-like play, into solvable parts: selecting games by player rating, encoding games as tokens, training the model to predict the next move, and turning its predictions into moves on the board",
          ],
        },
        {
          title: "Quartermaster",
          href: "https://github.com/flotilla-labs/quartermaster",
          subtitle: "Open-Source Multi-Agent Coding Orchestrator",
          notes: ["Rust, Tokio, SQLite, MCP, GitHub API"],
          bullets: [
            "Architected an agentic workflow that splits coding work across parallel agents, each in its own git worktree, picks each agent’s model from 489 across 9 providers, and lands the work as pull requests",
            "Gated AI-generated code: an independent reviewer agent must approve the exact commit, CI failures must be root-caused before a fix ships, and merges are pinned to the approved commit",
            "Designed a fault-tolerant state layer: in-memory SQLite mirrored to disk, at-least-once event delivery, and restart recovery that can never double-merge a pull request",
          ],
        },
        {
          title: "WMOJ",
          href: "https://wmoj.ca",
          subtitle: "Open-Source Competitive Programming Judge",
          notes: ["TypeScript, Next.js, PostgreSQL, Docker, C"],
          bullets: [
            "Co-founded a full-stack judge with 80 problems, timed contests, and live leaderboards, used by 3+ Halton District School Board schools, and built its grading server, which sandboxes untrusted Python and C++ submissions",
            "Found and fixed a bug that graded 94 real timeouts as wrong answers, using a C program to log exact CPU time",
            "Wrote 190+ unit tests and 39 end-to-end scenarios that CI replays against the real Docker image on every push, and ran a security review that fixed 70 defects and added 64 PostgreSQL row-level security policies",
          ],
        },
        {
          title: "Dr. Rocket",
          href: "https://github.com/MoizDev/Dr.-Rocket",
          subtitle: "Open-Source Racket IDE with a Debugger and Code Visualizer",
          notes: ["Rust, wgpu, Racket"],
          bullets: [
            "Built a GPU-rendered IDE with 0.2 ms keystrokes and 0% idle CPU, adopted by University of Waterloo first-years, with DrRacket’s stepper and debugger plus a visualizer that animates call frames, lists, and trees as code runs",
          ],
        },
      ],
    },
    {
      title: "Experience",
      kind: "entries",
      entries: [
        {
          title: "President, Computer Science Club & Director, WOSS TriOlympiad",
          subtitle: "White Oaks Secondary School",
          notes: ["Sept. 2024 – July 2026", "Oakville, ON"],
          bullets: [
            "Taught weekly data-structures, algorithms, and software-engineering lessons to a class of 50+ students",
            "Led a 15+ person executive team and ran a three-day physics, math, and CS competition drawing 100+ students",
          ],
        },
      ],
    },
  ],
};
