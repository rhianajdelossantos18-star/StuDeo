import { useEffect, useMemo, useState } from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Bookmark,
  MessageSquare,
  Plus,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CommunityComment,
  CommunityPost,
  CommunityTopic,
  UserAccount,
} from '../types/studeo.ts';
import { Avatar } from './Avatar.tsx';
import { formatRelativeTime } from '../lib/formatters.ts';
import {
  addCommunityComment,
  createCommunityPost,
  deleteCommunityPost,
  subscribePostComments,
  toggleSavedCommunityPost,
  voteCommunityComment,
  voteCommunityPost,
} from '../lib/firestoreStore.ts';

interface CommunityViewProps {
  posts: CommunityPost[];
  account: UserAccount;
  userVotes: Record<string, 1 | -1>;
  savedPostIds: Set<string>;
  composerOpen: boolean;
  onComposerOpenChange: (open: boolean) => void;
}

const TOPICS: CommunityTopic[] = [
  'Ask StuDeo',
  'Study Tips',
  'Experiences',
  'Motivation',
  'Resources',
];

export function CommunityView({
  posts,
  account,
  userVotes,
  savedPostIds,
  composerOpen,
  onComposerOpenChange,
}: CommunityViewProps) {
  const [sortBy, setSortBy] = useState<'hot' | 'new' | 'top'>('hot');
  const [topicFilter, setTopicFilter] = useState<'All' | CommunityTopic | 'Saved'>('All');
  const [query, setQuery] = useState('');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Composer fields
  const [newTopic, setNewTopic] = useState<CommunityTopic>('Ask StuDeo');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);

  // Comment reply state
  const [commentText, setCommentText] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (!selectedPostId) {
      setComments([]);
      return;
    }
    const unsub = subscribePostComments(
      selectedPostId,
      setComments,
      (err) => setError(err.message)
    );
    return () => unsub();
  }, [selectedPostId]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = posts.filter((post) => {
      if (topicFilter === 'Saved' && !savedPostIds.has(post.id)) return false;
      if (topicFilter !== 'All' && topicFilter !== 'Saved' && post.topic !== topicFilter) {
        return false;
      }
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.body.toLowerCase().includes(q) ||
        post.topic.toLowerCase().includes(q) ||
        post.authorAlias.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'new') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'top') {
        return b.score - a.score;
      }
      const aWeight = a.score + a.commentCount * 2;
      const bWeight = b.score + b.commentCount * 2;
      return bWeight - aWeight;
    });
  }, [posts, topicFilter, query, sortBy, savedPostIds]);

  const activePost = useMemo(
    () => posts.find((p) => p.id === selectedPostId) || null,
    [posts, selectedPostId]
  );

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim() || submittingPost) return;
    setSubmittingPost(true);
    setError(null);
    try {
      await createCommunityPost(account, {
        topic: newTopic,
        title: newTitle.trim(),
        body: newBody.trim(),
      });
      setNewTitle('');
      setNewBody('');
      onComposerOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish post');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleTopLevelComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    setError(null);
    try {
      await addCommunityComment(account, activePost.id, commentText.trim(), '');
      setCommentText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleNestedReply = async (parentId: string) => {
    if (!activePost || !replyText.trim() || submittingComment) return;
    setSubmittingComment(true);
    setError(null);
    try {
      await addCommunityComment(account, activePost.id, replyText.trim(), parentId);
      setReplyText('');
      setReplyingToId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post reply');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleShare = (postId: string) => {
    const shareText = `${window.location.origin}/#community/${postId}`;
    navigator.clipboard?.writeText(shareText).catch(() => {});
    setCopiedId(postId);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            StuDeo Community
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Anonymous discussions for verified StuDeo members—ask questions and share study experiences.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search threads..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>
          <button
            type="button"
            onClick={() => onComposerOpenChange(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg text-white accent-bg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            New Post
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Filter & Sort Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 studeo-surface-muted rounded-lg border studeo-border overflow-x-auto">
          {(['All', ...TOPICS, 'Saved'] as const).map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                setTopicFilter(topic);
                setSelectedPostId(null);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                topicFilter === topic
                  ? 'studeo-surface text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 studeo-surface-muted rounded-lg border studeo-border self-start md:self-auto">
          {(['hot', 'new', 'top'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSortBy(mode)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                sortBy === mode
                  ? 'studeo-surface text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-3">
          {activePost ? (
            <div className="studeo-surface border studeo-border rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b studeo-border flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedPostId(null)}
                  className="text-xs font-medium accent-text hover:underline"
                >
                  ← Back to all discussions
                </button>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {comments.length} {comments.length === 1 ? 'reply' : 'replies'}
                </span>
              </div>

              <div className="p-5 flex gap-4">
                <VoteColumn
                  score={activePost.score}
                  userVote={userVotes[activePost.id] || 0}
                  onVote={(dir) =>
                    voteCommunityPost(
                      account.uid,
                      activePost.id,
                      userVotes[activePost.id] || 0,
                      dir
                    )
                  }
                />

                <div className="min-w-0 flex-1">
                  <PostMeta post={activePost} />
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-2">
                    {activePost.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 mt-3 whitespace-pre-line">
                    {activePost.body}
                  </p>

                  <div className="mt-4 pt-3 border-t studeo-border flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <button
                      type="button"
                      onClick={() =>
                        toggleSavedCommunityPost(
                          account.uid,
                          activePost.id,
                          savedPostIds.has(activePost.id)
                        )
                      }
                      className={`inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 ${
                        savedPostIds.has(activePost.id) ? 'accent-text font-medium' : ''
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      <span>{savedPostIds.has(activePost.id) ? 'Saved' : 'Save'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(activePost.id)}
                      className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{copiedId === activePost.id ? 'Link copied' : 'Share'}</span>
                    </button>
                    {activePost.authorId === account.uid && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCommunityPost(activePost.id);
                          setSelectedPostId(null);
                        }}
                        className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete post</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleTopLevelComment}
                className="px-5 py-4 border-t studeo-border studeo-surface-muted space-y-3"
              >
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <Avatar
                    avatarId={account.avatarId}
                    alias={account.alias}
                    size="sm"
                  />
                  <span>
                    Commenting anonymously as{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {account.alias}
                    </strong>
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Share advice, encouragement, or a follow-up question..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!commentText.trim() || submittingComment}
                    className="px-4 py-2 text-xs font-medium rounded-lg text-white accent-bg disabled:opacity-45 transition-colors"
                  >
                    Post Comment
                  </button>
                </div>
              </form>

              <div className="p-5 border-t studeo-border space-y-5">
                {comments.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-4">
                    No comments yet. Start the conversation above.
                  </p>
                ) : (
                  <CommentTree
                    comments={comments}
                    parentId=""
                    userVotes={userVotes}
                    replyingToId={replyingToId}
                    replyText={replyText}
                    onSetReplyingTo={(id) => {
                      setReplyingToId(id === replyingToId ? null : id);
                      setReplyText('');
                    }}
                    onReplyTextChange={setReplyText}
                    onSubmitReply={handleNestedReply}
                    onVoteComment={(cmtId, dir) =>
                      voteCommunityComment(
                        account.uid,
                        activePost.id,
                        cmtId,
                        userVotes[cmtId] || 0,
                        dir
                      )
                    }
                  />
                )}
              </div>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="studeo-surface border studeo-border rounded-xl py-16 px-6 text-center">
              <MessageSquare className="h-8 w-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {posts.length === 0
                  ? 'The community is brand new—no posts yet'
                  : 'No matching posts found'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Be the first verified member to ask a question or share something encouraging.
              </p>
              <button
                type="button"
                onClick={() => onComposerOpenChange(true)}
                className="mt-4 px-4 py-2 text-xs font-medium rounded-lg text-white accent-bg transition-colors"
              >
                Create First Post
              </button>
            </div>
          ) : (
            filteredPosts.map((post) => {
              const saved = savedPostIds.has(post.id);
              return (
                <article
                  key={post.id}
                  className="studeo-surface border studeo-border rounded-xl p-4 sm:p-5 flex gap-4 transition-colors"
                >
                  <VoteColumn
                    score={post.score}
                    userVote={userVotes[post.id] || 0}
                    onVote={(dir) =>
                      voteCommunityPost(
                        account.uid,
                        post.id,
                        userVotes[post.id] || 0,
                        dir
                      )
                    }
                  />

                  <div className="min-w-0 flex-1">
                    <PostMeta post={post} />

                    <button
                      type="button"
                      onClick={() => setSelectedPostId(post.id)}
                      className="block text-left mt-1.5 group"
                    >
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:underline">
                        {post.title}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-3 leading-relaxed">
                        {post.body}
                      </p>
                    </button>

                    <div className="mt-3.5 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={() => setSelectedPostId(post.id)}
                        className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span className="font-mono tabular-nums">
                          {post.commentCount}
                        </span>
                        <span>
                          {post.commentCount === 1 ? 'comment' : 'comments'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          toggleSavedCommunityPost(account.uid, post.id, saved)
                        }
                        className={`inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors ${
                          saved ? 'accent-text font-medium' : ''
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>{saved ? 'Saved' : 'Save'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleShare(post.id)}
                        className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>{copiedId === post.id ? 'Copied' : 'Share'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Anonymous Identity & Guidelines Sidebar */}
        <aside className="xl:col-span-4 space-y-5">
          <div className="studeo-surface border studeo-border rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Your Anonymous Identity
            </h3>
            <div className="mt-3 flex items-center gap-3">
              <Avatar
                avatarId={account.avatarId}
                alias={account.alias}
                size="lg"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {account.alias}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verified anonymous member
                </p>
              </div>
            </div>
            {account.motto && (
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                &ldquo;{account.motto}&rdquo;
              </p>
            )}
          </div>

          <div className="studeo-surface border studeo-border rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Community Guidelines
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <li>01. Keep discussions supportive—share honest study advice and questions.</li>
              <li>02. Identities are anonymous; never ask for or share personal contact info.</li>
              <li>03. Tag posts by topic so fellow learners can browse easily.</li>
            </ul>
          </div>
        </aside>
      </div>

      {/* New Post Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[1px] p-4"
          onClick={() => onComposerOpenChange(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create Community Post"
            className="w-full max-w-lg studeo-surface border studeo-border rounded-xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b studeo-border">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Start a Community Thread
              </h2>
              <button
                type="button"
                onClick={() => onComposerOpenChange(false)}
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Topic
                </label>
                <select
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value as CommunityTopic)}
                  className="w-full px-3 py-2 text-sm rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Title
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ask a question or share an experience..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Body
                </label>
                <textarea
                  rows={5}
                  required
                  maxLength={4000}
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="Share context, study tips, or encouragement..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onComposerOpenChange(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border studeo-border text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPost}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-white accent-bg disabled:opacity-50 transition-colors"
                >
                  {submittingPost ? 'Publishing...' : 'Publish Anonymously'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function VoteColumn({
  score,
  userVote,
  onVote,
}: {
  score: number;
  userVote: 1 | -1 | 0;
  onVote: (dir: 1 | -1) => void;
}) {
  return (
    <div className="flex flex-col items-center gap-0.5 shrink-0 select-none">
      <button
        type="button"
        aria-label="Upvote"
        onClick={() => onVote(1)}
        className={`p-1 rounded-md transition-colors ${
          userVote === 1
            ? 'accent-text studeo-surface-muted'
            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
        }`}
      >
        <ArrowBigUp className="h-5 w-5" />
      </button>
      <span className="text-xs font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200 py-0.5">
        {score}
      </span>
      <button
        type="button"
        aria-label="Downvote"
        onClick={() => onVote(-1)}
        className={`p-1 rounded-md transition-colors ${
          userVote === -1
            ? 'text-red-600 dark:text-red-400 studeo-surface-muted'
            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
        }`}
      >
        <ArrowBigDown className="h-5 w-5" />
      </button>
    </div>
  );
}

function PostMeta({ post }: { post: CommunityPost }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
      <span className="font-medium text-slate-800 dark:text-slate-200">
        {post.topic}
      </span>
      <span aria-hidden="true">·</span>
      <div className="inline-flex items-center gap-1.5">
        <Avatar avatarId={post.authorAvatarId} alias={post.authorAlias} size="sm" />
        <span>{post.authorAlias}</span>
      </div>
      <span aria-hidden="true">·</span>
      <span className="font-mono tabular-nums">{formatRelativeTime(post.createdAt)}</span>
    </div>
  );
}

function CommentTree({
  comments,
  parentId,
  userVotes,
  replyingToId,
  replyText,
  onSetReplyingTo,
  onReplyTextChange,
  onSubmitReply,
  onVoteComment,
  depth = 0,
}: {
  comments: CommunityComment[];
  parentId: string;
  userVotes: Record<string, 1 | -1>;
  replyingToId: string | null;
  replyText: string;
  onSetReplyingTo: (id: string) => void;
  onReplyTextChange: (val: string) => void;
  onSubmitReply: (parentId: string) => void;
  onVoteComment: (commentId: string, dir: 1 | -1) => void;
  depth?: number;
}) {
  const branch = comments.filter((c) => c.parentCommentId === parentId);
  if (branch.length === 0) return null;

  return (
    <div
      className={
        depth > 0
          ? 'ml-6 pl-4 border-l studeo-border space-y-4'
          : 'space-y-5'
      }
    >
      {branch.map((comment) => {
        const isReplying = replyingToId === comment.id;
        const vote = userVotes[comment.id] || 0;
        return (
          <div key={comment.id} className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Avatar
                avatarId={comment.authorAvatarId}
                alias={comment.authorAlias}
                size="sm"
              />
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {comment.authorAlias}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {formatRelativeTime(comment.createdAt)}
              </span>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {comment.body}
            </p>

            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Upvote comment"
                  onClick={() => onVoteComment(comment.id, 1)}
                  className={`p-0.5 rounded ${vote === 1 ? 'accent-text' : ''}`}
                >
                  <ArrowBigUp className="h-4 w-4" />
                </button>
                <span className="font-mono tabular-nums font-medium">
                  {comment.score}
                </span>
                <button
                  type="button"
                  aria-label="Downvote comment"
                  onClick={() => onVoteComment(comment.id, -1)}
                  className={`p-0.5 rounded ${
                    vote === -1 ? 'text-red-600 dark:text-red-400' : ''
                  }`}
                >
                  <ArrowBigDown className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSetReplyingTo(comment.id)}
                className="font-medium hover:text-slate-900 dark:hover:text-slate-100"
              >
                {isReplying ? 'Cancel' : 'Reply'}
              </button>
            </div>

            {isReplying && (
              <div className="pt-1 flex gap-2">
                <input
                  type="text"
                  maxLength={2000}
                  value={replyText}
                  onChange={(e) => onReplyTextChange(e.target.value)}
                  placeholder="Write an anonymous reply..."
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border studeo-border studeo-surface text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => onSubmitReply(comment.id)}
                  disabled={!replyText.trim()}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg text-white accent-bg disabled:opacity-45"
                >
                  Reply
                </button>
              </div>
            )}

            <CommentTree
              comments={comments}
              parentId={comment.id}
              userVotes={userVotes}
              replyingToId={replyingToId}
              replyText={replyText}
              onSetReplyingTo={onSetReplyingTo}
              onReplyTextChange={onReplyTextChange}
              onSubmitReply={onSubmitReply}
              onVoteComment={onVoteComment}
              depth={depth + 1}
            />
          </div>
        );
      })}
    </div>
  );
}
