<script lang="ts">
    import "./layout.css";
    import { ModeWatcher, mode, toggleMode } from "mode-watcher";
    import { Button } from "$lib/components/ui/button";
    import { Sun, Moon } from "phosphor-svelte";
    import Footer from "$lib/components/Footer.svelte";
    import Socials from "$lib/components/Socials.svelte";
    import { page } from "$app/state";
    import { resolve } from "$app/paths";
    import { browser } from "$app/environment";
    import { onDestroy } from "svelte";
    import type { LayoutProps } from "./$types";

    let { data, children }: LayoutProps = $props();

    // easter egg: flicker through furry emotes when the title is hovered/focused
    const faces = [
        "⚞^. .^⚟",
        "ฅ^•ﻌ•^ฅ",
        "(=^･ω･^=)",
        "/ᐠ｡ꞈ｡ᐟ\\",
        "ʕ•ᴥ•ʔ",
        "(•ᴥ•)",
        "=^._.^=",
        "(=｀ω´=)",
        "^•ﻌ•^",
        "(ↀᴥↀ)",
        "(=ↀωↀ=)",
        "ᘛ⁐̤ᕐᐷ",
    ];

    let emoting = $state(false);
    let faceIndex = $state(0);
    let timer: ReturnType<typeof setInterval> | null = null;

    function startEmote() {
        emoting = true;
        if (
            window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
            timer
        )
            return; // reduced motion: show one static face, no flicker
        timer = setInterval(() => {
            let next = faceIndex;
            while (next === faceIndex && faces.length > 1)
                next = Math.floor(Math.random() * faces.length);
            faceIndex = next;
        }, 75);
    }

    function stopEmote() {
        emoting = false;
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
    }

    onDestroy(() => {
        if (timer) clearInterval(timer);
    });

    // pageview beacon: a view counts only once the page has actually been
    // on screen for a moment in a real browser. Scanners and plain HTTP
    // clients never run this; the server filters the rest.
    const VIEW_DELAY_MS = 2000;
    let firstView = true;
    $effect(() => {
        if (!browser || navigator.webdriver) return;
        const path = page.url.pathname; // tracked dep — restarts on SPA nav
        // external referrer only applies to the landing page, not SPA navs
        const referrer = firstView ? document.referrer : "";
        firstView = false;
        let viewTimer: ReturnType<typeof setTimeout> | undefined;
        let sent = false;

        const send = () => {
            sent = true;
            navigator.sendBeacon?.(
                "/api/analytics/view",
                new Blob([JSON.stringify({ path, referrer })], {
                    type: "text/plain",
                }),
            );
        };
        const arm = () => {
            if (!sent && !viewTimer && document.visibilityState === "visible")
                viewTimer = setTimeout(send, VIEW_DELAY_MS);
        };
        const disarm = () => {
            clearTimeout(viewTimer);
            viewTimer = undefined;
        };
        const onVisibility = () =>
            document.visibilityState === "visible" ? arm() : disarm();

        arm();
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            disarm();
            document.removeEventListener("visibilitychange", onVisibility);
        };
    });

    // time-on-page beacon: measure visible dwell time and report it per pageview.
    // Re-runs on client-side navigation (keyed on pathname); cookieless.
    $effect(() => {
        if (!browser) return;
        const path = page.url.pathname; // tracked dep — restarts on SPA nav
        let activeSince = Date.now();
        let accrued = 0;
        let sent = false;

        const flush = () => {
            if (sent) return;
            sent = true;
            const ms =
                accrued +
                (document.visibilityState === "visible"
                    ? Date.now() - activeSince
                    : 0);
            if (ms <= 0) return;
            navigator.sendBeacon?.(
                "/api/analytics/beacon",
                new Blob([JSON.stringify({ path, ms })], { type: "text/plain" }),
            );
        };

        const onVisibility = () => {
            if (document.visibilityState === "hidden") {
                accrued += Date.now() - activeSince;
                flush();
            } else {
                activeSince = Date.now();
                sent = false; // returned to tab — allow a fresh flush later
            }
        };

        document.addEventListener("visibilitychange", onVisibility);
        // pagehide is more reliable than unload on mobile/bfcache
        window.addEventListener("pagehide", flush);

        return () => {
            flush();
            document.removeEventListener("visibilitychange", onVisibility);
            window.removeEventListener("pagehide", flush);
        };
    });

    const title = "/bin/calirko";
    const description = $derived(data.slogan);
    const canonicalUrl = $derived(page.url.href);
    const imageUrl = "https://calirko.com/favicon.png";
</script>

<svelte:head>
    <link
        rel="icon"
        href={mode.current === "light"
            ? "/favicon-light.png"
            : "/favicon-dark.png"}
    />
    <link rel="canonical" href={canonicalUrl} />
    <title>{title}</title>
    <meta name="description" content={description} />
    <meta name="author" content="calirko" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content={title} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={canonicalUrl} />
    <meta property="og:image" content={imageUrl} />

    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content={title} />
    <meta name="twitter:description" content={description} />
    <meta name="twitter:image" content={imageUrl} />

    {#if data.accentHue != null}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- numeric value only -->
        {@html `<style>:root{--tint-h:${Math.round(data.accentHue)};--tint-c:0.015}</style>`}
    {/if}
</svelte:head>

<ModeWatcher />

<div class="max-w-2xl mx-auto min-h-screen flex flex-col">
        <header class="px-4 sm:px-6 py-4">
            <div class="flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <a
                        href={resolve("/")}
                        class="font-bold text-2xl mb-1 typewriter-link relative"
                        onmouseenter={startEmote}
                        onmouseleave={stopEmote}
                        onfocus={startEmote}
                        onblur={stopEmote}
                        ><span class="typewriter-text" class:opacity-0={emoting}
                            ><span class="text-muted-foreground">/</span
                            >bin<span class="text-muted-foreground">/</span
                            >calirko</span
                        >{#if emoting}<span class="emote-face" aria-hidden="true"
                                >{faces[faceIndex]}</span
                            >{/if}</a
                    >
                    <p class="text-xs text-muted-foreground mt-0.5">
                        {data.slogan}
                    </p>
                </div>
                <div class="flex items-center gap-1">
                    <Socials hasDiscord={data.hasDiscord} />
                    <span class="h-4 w-px bg-border mx-1" aria-hidden="true"></span>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        onclick={toggleMode}
                        aria-label="toggle theme"
                    >
                        {#if mode.current === "dark"}
                            <Sun size={15} />
                        {:else}
                            <Moon size={15} />
                        {/if}
                    </Button>
                </div>
            </div>
        </header>

        <main class="flex-1 flex flex-col">
            {@render children()}
        </main>

        <Footer postCount={data.postCount} hasDiscord={data.hasDiscord} />
</div>
