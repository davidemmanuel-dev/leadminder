import Link from "next/link";
import { PersonAvatar } from "@/components/look/person";
import { Icon } from "@/components/ui/icon";
import type { BirthdayClient } from "@/lib/birthdays/queries";
import { whatsAppLink } from "@/lib/contacts/links";
import { firstName } from "@/lib/format/name";

/** Clients with a birthday today, each with a ready "happy birthday" on WhatsApp. */
export function Birthdays({ people, callingCode, business }: { people: BirthdayClient[]; callingCode?: string; business: string }) {
  if (people.length === 0) return null;
  return (
    <section aria-labelledby="birthdays-title" className="px-4 pt-4 sm:px-6">
      <h2 id="birthdays-title" className="small flex items-center gap-1.5 pb-2 font-bold text-ink-2">
        <Icon name="birthday" className="size-4" />
        Birthdays today
      </h2>
      <ul className="flex flex-col gap-2">
        {people.map((person) => {
          const name = firstName(person.full_name) || person.full_name;
          const link = person.phone ? whatsAppLink(person.phone, callingCode, `Happy birthday, ${name}! Wishing you a lovely year ahead. From all of us at ${business}.`) : null;
          return (
            <li key={person.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
              <PersonAvatar id={person.id} name={person.full_name} />
              <Link href={`/contacts/${person.id}`} className="min-w-0 flex-1 truncate font-bold text-ink">
                {person.full_name}
              </Link>
              {link && (
                <a href={link} target="_blank" rel="noopener noreferrer" aria-label={`Wish happy birthday to ${person.full_name} on WhatsApp`} className="pill shrink-0">
                  <Icon name="whatsapp" className="size-4" />
                  <span className="sm:hidden">Wish</span>
                  <span className="hidden sm:inline">Wish happy birthday</span>
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
