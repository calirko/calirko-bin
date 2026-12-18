<script lang="ts">
    import {
        GithubLogoIcon,
        XLogoIcon,
        TumblrLogoIcon,
        DiscordLogoIcon,
    } from "phosphor-svelte";
    import { Button } from "$lib/components/ui/button";

    let {
        hasDiscord = false,
        size = 14,
        class: className = "",
    }: { hasDiscord?: boolean; size?: number; class?: string } = $props();

    const links = $derived([
        { href: "https://github.com/calirko", label: "GitHub", icon: GithubLogoIcon },
        { href: "https://x.com/calirkoo", label: "X", icon: XLogoIcon },
        { href: "https://calirko.tumblr.com", label: "Tumblr", icon: TumblrLogoIcon },
        // /discord redirects to the invite set in admin settings
        ...(hasDiscord
            ? [{ href: "/discord", label: "Discord", icon: DiscordLogoIcon }]
            : []),
    ]);
</script>

<div class="flex items-center gap-0.5 {className}">
    {#each links as link (link.href)}
        <Button
            href={link.href}
            variant="ghost"
            size="icon-xs"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
            title={link.label}
        >
            <link.icon {size} />
        </Button>
    {/each}
</div>
