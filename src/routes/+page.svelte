<script lang="ts">
    import type { PageProps } from "./$types";
    import * as Card from "$lib/components/ui/card";
    import { Button } from "$lib/components/ui/button";
    import { Link } from "$lib/components/ui/link";
    import { Badge } from "$lib/components/ui/badge";
    import PostCard from "$lib/components/PostCard.svelte";

    let { data }: PageProps = $props();
</script>

<nav class="flex items-center px-4 sm:px-6">
    <div class="flex gap-4 py-3">
        <Link
            href="/?tab=posts"
            class={data.tab === "posts"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"}
        >
            posts
        </Link>
        <Link
            href="/?tab=tags"
            class={data.tab === "tags"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"}
        >
            tags
        </Link>
        <Link
            href="/?tab=about"
            class={data.tab === "about"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"}
        >
            about
        </Link>
    </div>
    {#if data.isAdmin}
        <Link
            href="/admin"
            class="ml-auto text-muted-foreground hover:text-foreground"
        >
            + new post
        </Link>
    {/if}
</nav>

{#if data.tab === "posts"}
    {#if data.filterTag}
        <div class="pl-4 sm:pl-6 py-2 flex items-center gap-2 text-sm">
            <span class="text-muted-foreground">filtered by</span>
            <Badge variant="outline">#{data.filterTag}</Badge>
            <Button href="/?tab=posts" variant="ghost" size="xs">clear</Button>
        </div>
    {/if}

    {#if data.posts.length === 0}
        <p class="text-muted-foreground text-sm">no posts yet.</p>
    {:else}
        <div class="flex flex-col">
            {#each data.posts as post}
                <PostCard {post} isAdmin={data.isAdmin} />
            {/each}
        </div>
    {/if}
{:else if data.tab === "tags"}
    <div class="px-4 sm:px-6 py-4">
        {#if data.tags.length === 0}
            <p class="text-muted-foreground text-sm">no tags yet.</p>
        {:else}
            <div class="flex flex-col gap-2">
                {#each data.tags as tag}
                    <div class="flex items-center gap-2">
                        <Badge
                            href="/?tab=posts&tag={tag.name}"
                            variant="outline"
                            ><span
                                ><span class="text-muted-foreground">#</span
                                >{tag.name}</span
                            ></Badge
                        >
                        <span class="text-sm text-muted-foreground"
                            >({tag.count})</span
                        >
                    </div>
                {/each}
            </div>
        {/if}
    </div>
{:else if data.tab === "about"}
    <div class="flex px-4 sm:px-6 py-4 flex-col gap-y-2">
        <b>this is /bin/calirko</b>
        <p class="text-justify text-muted-foreground text-sm">
            a place for notes, files, and things worth keeping.
        </p>
        <p class="text-justify text-muted-foreground text-sm">
            i'm just a chill fur who made this small corner of calirko.com to
            put some tech to the test and vent stuff and ideas for anyone to
            read.
        </p>
        <p class="text-justify text-muted-foreground text-sm">
            my music taste is all over the place, it doesn't fit any genre...
            progressive metal one day, uptempo or breakcore the next.
        </p>
        <p class="text-justify text-muted-foreground text-sm">
            i like coding, mostly web stuff, and i'm always poking at something
            new. you'll definitely see a pattern in my stacks lol
        </p>
        <p class="text-justify text-muted-foreground text-sm">
            yup, i'm a furry and pretty whatever about it. i don't take much
            part in the fandom though.
        </p>
        <p class="text-justify text-muted-foreground text-sm">
            anyway, feel free to hit me up and be friends!
            {#if data.hasDiscord}join my <a
                    href="/discord"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-foreground underline underline-offset-2"
                    >discord</a
                > or add{:else}add{/if} me, it's calirko (everything's calirko :p)
        </p>
    </div>
{/if}
