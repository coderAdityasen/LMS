import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getResourceDownloadUrl } from "@/lib/data/repository";

export async function GET(
  _request: Request,
  context: { params: Promise<{ resourceId: string }> },
) {
  const { resourceId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Sign in required.", { status: 401 });
  }

  const result = await getResourceDownloadUrl(resourceId, user);
  if (!result.ok && result.reason === "missing") {
    return new NextResponse("Resource not found.", { status: 404 });
  }
  if (!result.ok && result.reason === "forbidden") {
    return new NextResponse("Enroll in the course to download this resource.", { status: 403 });
  }

  const response = NextResponse.redirect(result.url, 307);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
