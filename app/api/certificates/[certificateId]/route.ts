import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getCertificateForDownload } from "@/lib/data/repository";
import { buildCertificatePdf } from "@/lib/pdf/certificate-pdf";

export async function GET(
  _request: Request,
  context: { params: Promise<{ certificateId: string }> },
) {
  const { certificateId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Sign in required.", { status: 401 });
  }

  const result = await getCertificateForDownload(certificateId, user);
  if (!result.ok && result.reason === "missing") {
    return new NextResponse("Certificate not found.", { status: 404 });
  }
  if (!result.ok && result.reason === "forbidden") {
    return new NextResponse("You do not have access to this certificate.", { status: 403 });
  }

  const cert = result.certificate;
  const pdf = buildCertificatePdf({
    studentName: cert.completion_meta.student_name,
    courseTitle: cert.completion_meta.course_title,
    partner: cert.completion_meta.partner,
    instructorName: cert.completion_meta.instructor_name,
    certificateCode: cert.certificate_code,
    issuedAt: cert.issued_at,
    lessonsCompleted: cert.completion_meta.lessons_completed,
    totalLessons: cert.completion_meta.total_lessons,
    assessmentsPassed: cert.completion_meta.assessments_passed,
    totalAssessments: cert.completion_meta.total_assessments,
  });

  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="certificate-${cert.certificate_code}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
