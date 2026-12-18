<script lang="ts">
    import Socials from "$lib/components/Socials.svelte";
    const { postCount, hasDiscord = false } = $props();
</script>

<footer class="px-4 sm:px-6 py-4 mt-auto">
    <div class="flex items-center justify-between">
        <p class="text-xs text-muted-foreground">
            end of log. you've just read {postCount || 0} posts
        </p>
        <Socials {hasDiscord} />
    </div>
</footer>
