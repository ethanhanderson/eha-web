import type { Profile, UiCopy } from "../content/types.ts";
import type { SocialName } from "../icons/social.ts";
import { Icon, SocialMark } from "../components/icons/Icon.tsx";
import { useCopyEmail } from "../hooks/useCopyEmail.ts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ICON } from "./styles.ts";

// The copy icons cross-fade from "copy" to "check" while the button has data-state="copied".
const COPY_ICON = `${ICON} col-start-1 row-start-1 transition-[opacity,scale,filter] duration-300 ease-icon`;

/** The brand mark for each profile link, by its label; a link without one keeps only its text. */
const MARK: Readonly<Record<string, SocialName>> = { X: "x", GitHub: "github" };

function CopyButton({ profile, ui }: { profile: Profile; ui: UiCopy }) {
  const copier = useCopyEmail(profile.email, ui);
  return (
    <Button
      variant="quiet"
      className="max-sm:w-10 max-sm:justify-center max-sm:px-0"
      data-copy={profile.email}
      data-state={copier.state}
      onClick={() => void copier.copy()}
    >
      <span className="inline-grid size-4" aria-hidden="true">
        <Icon
          name="copy"
          className={`${COPY_ICON} group-data-[state=copied]:scale-25 group-data-[state=copied]:opacity-0 group-data-[state=copied]:blur-[4px]`}
        />
        <Icon
          name="check"
          className={`${COPY_ICON} scale-25 text-live opacity-0 blur-[4px] group-data-[state=copied]:scale-100 group-data-[state=copied]:opacity-100 group-data-[state=copied]:blur-[0px]`}
        />
      </span>
      <span className="max-sm:sr-only" data-copy-label="">
        {ui.actions.copyEmail}
      </span>
    </Button>
  );
}

function LinkItem({ link }: { link: Profile["links"][number] }) {
  const mark = MARK[link.label];
  return (
    <li>
      <Button
        variant="accent"
        className="max-sm:w-10 max-sm:justify-center max-sm:px-0"
        render={<a href={link.href} target="_blank" rel="noopener noreferrer" />}
        nativeButton={false}
      >
        {mark ? <SocialMark name={mark} className="size-4 shrink-0 sm:hidden" /> : null}
        <span className={mark ? "max-sm:sr-only" : ""}>{link.label}</span>
        <Icon name="arrow-up-right" className={`${ICON} max-sm:hidden`} />
      </Button>
    </li>
  );
}

/**
 * The contact card: email, copy (useCopyEmail + toast), then X and GitHub as outlined pills; one row at every
 * width, icon-only buttons with screen-reader labels under sm.
 */
export function Contact({ profile, ui }: { profile: Profile; ui: UiCopy }) {
  return (
    <Card
      variant="brand"
      tone="raised"
      fill
      render={<section />}
      className="flex min-h-14 items-center justify-between gap-1 py-2 pr-2 pl-4 sm:gap-3 sm:pr-3 sm:pl-card"
      id="contact"
      aria-label={ui.headings.contact}
      data-enter="rise"
    >
      <div className="flex min-w-0 items-center gap-1">
        <a
          className="min-w-0 truncate text-body font-semibold max-sm:text-caption underline decoration-transparent decoration-[1.5px] underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-primary"
          href={`mailto:${profile.email}`}
        >
          {profile.email}
        </a>
        <CopyButton profile={profile} ui={ui} />
      </div>
      <ul className="flex shrink-0 gap-1 sm:gap-2" role="list">
        {profile.links.map((link) => (
          <LinkItem key={link.href} link={link} />
        ))}
      </ul>
    </Card>
  );
}
