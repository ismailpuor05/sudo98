interface Props {
  tagsHref: string;
}

/** Bottom link from the compact sidebar to the full /tags page. */
export default function SidebarAllTagsLink({ tagsHref }: Props) {
  return (
    <a
      href={tagsHref}
      class="flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs font-bold text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
    >
      <span>نمایش همهٔ دسته‌ها ←</span>
    </a>
  );
}
