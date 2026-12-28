import { redirect } from "next/navigation";

/** The list of business parts moved to More; old links and bookmarks still work. */
export default function BusinessPage() {
  redirect("/more");
}
