import { formatDate } from "@/lib/utils";

function pdfSafe(text: string) {
  return text
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, "-")
    .replace(/[^\x20-\x7E]/g, "");
}

function escapePdf(text: string) {
  return pdfSafe(text).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = pdfSafe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function centerX(text: string, size: number, bold = false): number {
  const factor = bold ? 0.54 : 0.49;
  const estWidth = pdfSafe(text).length * size * factor;
  return Math.max(58, Math.round(396 - estWidth / 2));
}

function drawText(
  lines: string[],
  text: string,
  x: number,
  y: number,
  font: "F1" | "F2",
  size: number,
  rgb: [number, number, number],
) {
  const safe = escapePdf(text);
  lines.push(`${rgb[0]} ${rgb[1]} ${rgb[2]} rg`);
  lines.push(`BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${safe}) Tj ET`);
}

/** Builds a landscape executive PDF-1.4 completion certificate with verification metadata. */
export function buildCertificatePdf(input: {
  studentName: string;
  courseTitle: string;
  partner: string;
  instructorName: string;
  certificateCode: string;
  issuedAt: string;
  lessonsCompleted: number;
  totalLessons: number;
  assessmentsPassed: number;
  totalAssessments: number;
}): Buffer {
  const cmds: string[] = [];

  // Background paper accent + outer deep purple frame + inner gold accent border
  cmds.push("0.985 0.982 0.996 rg 0 0 792 612 re f");
  cmds.push("0.424 0.176 0.725 RG 3 w 24 24 744 564 re S");
  cmds.push("0.831 0.627 0.141 RG 1.2 w 34 34 724 544 re S");

  // Subtle decorative divider line
  cmds.push("0.424 0.176 0.725 RG 0.8 w 220 455 m 572 455 l S");
  cmds.push("0.831 0.627 0.141 RG 1 w 170 285 m 622 285 l S");

  const brandHeader = "EMINENCE CAREER SOLUTION";
  drawText(
    cmds,
    brandHeader,
    centerX(brandHeader, 13, true),
    530,
    "F2",
    13,
    [0.424, 0.176, 0.725],
  );

  const heading = "CERTIFICATE OF COMPLETION";
  drawText(
    cmds,
    heading,
    centerX(heading, 29, true),
    475,
    "F2",
    29,
    [0.09, 0.04, 0.16],
  );

  const subLabel = "THIS CREDENTIAL IS PROUDLY PRESENTED TO";
  drawText(
    cmds,
    subLabel,
    centerX(subLabel, 10.5, true),
    422,
    "F2",
    10.5,
    [0.42, 0.45, 0.51],
  );

  const recipient = pdfSafe(input.studentName || "Learner");
  drawText(
    cmds,
    recipient,
    centerX(recipient, 30, true),
    374,
    "F2",
    30,
    [0.424, 0.176, 0.725],
  );

  const earnedMsg = "for successfully fulfilling all coursework and assessment requirements in";
  drawText(
    cmds,
    earnedMsg,
    centerX(earnedMsg, 12, false),
    330,
    "F1",
    12,
    [0.24, 0.27, 0.34],
  );

  const titleLines = wrapLines(input.courseTitle, 44).slice(0, 2);
  let titleY = titleLines.length > 1 ? 250 : 242;
  for (const line of titleLines) {
    drawText(
      cmds,
      line,
      centerX(line, 20, true),
      titleY,
      "F2",
      20,
      [0.09, 0.04, 0.16],
    );
    titleY -= 26;
  }

  const programMeta = `${input.partner || "Eminence Career Solution"}  |  Instructor: ${
    input.instructorName || "Eminence Faculty"
  }`;
  drawText(
    cmds,
    programMeta,
    centerX(programMeta, 11, false),
    190,
    "F1",
    11,
    [0.35, 0.38, 0.45],
  );

  const progressText =
    input.totalAssessments > 0
      ? `Lessons Completed: ${input.lessonsCompleted}/${input.totalLessons}   |   Assessments Passed: ${input.assessmentsPassed}/${input.totalAssessments}`
      : `Lessons Completed: ${input.lessonsCompleted}/${input.totalLessons}`;
  drawText(
    cmds,
    progressText,
    centerX(progressText, 10.5, false),
    166,
    "F1",
    10.5,
    [0.42, 0.45, 0.51],
  );

  // Signature & Verification Footer
  cmds.push("0.78 0.80 0.85 RG 0.8 w 64 106 m 244 106 l S");
  cmds.push("0.78 0.80 0.85 RG 0.8 w 548 106 m 728 106 l S");

  drawText(cmds, formatDate(input.issuedAt), 64, 115, "F2", 11, [0.09, 0.04, 0.16]);
  drawText(cmds, "Date Issued", 64, 92, "F1", 9.5, [0.42, 0.45, 0.51]);

  drawText(cmds, input.instructorName || "Eminence Academic Board", 548, 115, "F2", 11, [
    0.09,
    0.04,
    0.16,
  ]);
  drawText(cmds, "Program Director & Instructor", 548, 92, "F1", 9.5, [0.42, 0.45, 0.51]);

  const verifyCodeText = `Credential ID: ${input.certificateCode}`;
  drawText(
    cmds,
    verifyCodeText,
    centerX(verifyCodeText, 10, true),
    108,
    "F2",
    10,
    [0.424, 0.176, 0.725],
  );
  const verifyHint = `Verify at /certificates/verify/${input.certificateCode}`;
  drawText(cmds, verifyHint, centerX(verifyHint, 8.5, false), 92, "F1", 8.5, [0.42, 0.45, 0.51]);

  const stream = cmds.join("\n");
  const objects = [
    "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj",
    "2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj",
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 792 612]/Contents 4 0 R/Resources<</Font<</F1 5 0 R/F2 6 0 R>>>>>>endobj",
    `4 0 obj<</Length ${Buffer.byteLength(stream)}>>stream\n${stream}\nendstream\nendobj`,
    "5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj",
    "6 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>endobj",
  ];

  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body));
    body += `${obj}\n`;
  }
  const xrefAt = Buffer.byteLength(body);
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xrefAt}\n%%EOF`;

  return Buffer.from(body + xref, "utf8");
}
