import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getSubmissionDownloadUrl } from "@/lib/data/repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ submissionId: string }> },
) {
  const { submissionId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Sign in required.", { status: 401 });
  }

  const result = await getSubmissionDownloadUrl(submissionId, user);
  if (!result.ok && result.reason === "missing") {
    return new NextResponse("Submission file not found.", { status: 404 });
  }
  if (!result.ok && result.reason === "forbidden") {
    return new NextResponse("You do not have access to this submission file.", { status: 403 });
  }

  const response = NextResponse.redirect(result.url, 307);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
