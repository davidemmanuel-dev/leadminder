import { OutsidePage } from "@/components/look/outside-page";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return <OutsidePage>{children}</OutsidePage>;
}
