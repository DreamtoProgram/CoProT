"""
Smart, case-insensitive DSA problem search with:
- separator normalization ("linked-list" == "linked list")
- singular/plural handling ("string" <-> "strings")
- related DSA concept / synonym expansion
- simple relevance ranking (exact title/topic matches first)
"""

import re


# Add or edit topic groups here anytime to expand smart search.
RELATED_TERMS: dict[str, list[str]] = {
    "linked list": [
        "linked list", "linkedlist", "singly linked", "doubly linked",
        "circular linked", "reverse list", "merge list", "fast and slow",
        "floyd", "cycle", "node", "head", "tail", "lru"
    ],
    "string": [
        "string", "substring", "subsequence", "anagram", "palindrome",
        "character", "prefix", "suffix", "sliding window", "pattern matching"
    ],
    "array": [
        "array", "subarray", "matrix", "grid", "interval",
        "prefix sum", "two pointer", "sliding window", "kadane"
    ],
    "tree": [
        "tree", "binary tree", "bst", "binary search tree", "trie",
        "traversal", "inorder", "preorder", "postorder", "lca", "dfs", "bfs"
    ],
    "graph": [
        "graph", "bfs", "dfs", "dijkstra", "topological", "topo sort",
        "union find", "dsu", "kruskal", "prim", "shortest path", "dag", "cycle"
    ],
    "dynamic programming": [
        "dp", "dynamic programming", "memoization", "tabulation",
        "knapsack", "coin change", "lis", "lcs", "subsequence"
    ],
    "stack": [
        "stack", "monotonic stack", "parentheses", "bracket", "next greater"
    ],
    "queue": [
        "queue", "deque", "priority queue", "bfs", "heap"
    ],
    "binary search": [
        "binary search", "lower bound", "upper bound", "rotated array", "search space"
    ],
    "hash map": [
        "hash", "hashmap", "hash map", "hash table", "hashset", "frequency", "complement"
    ],
    "two pointer": [
        "two pointer", "two pointers", "fast and slow", "left right", "sliding window"
    ],
    "sliding window": [
        "sliding window", "window", "substring", "subarray", "two pointer"
    ],
    "backtracking": [
        "backtracking", "recursion", "recursive", "subset", "permutation", "combination"
    ],
    "heap": [
        "heap", "priority queue", "min heap", "max heap", "top k", "kth"
    ],
    "greedy": [
        "greedy", "interval", "jump game", "activity selection", "sorting"
    ],
    "bit": [
        "bit", "bitwise", "xor", "bitmask", "shift"
    ],
    "math": [
        "math", "gcd", "lcm", "prime", "modulo", "combinatorics"
    ],
}

# Short aliases users commonly type in the search bar
ALIASES: dict[str, str] = {
    "ll": "linked list",
    "linkedlist": "linked list",
    "linked-list": "linked list",
    "singly": "linked list",
    "doubly": "linked list",
    "circular": "linked list",
    "str": "string",
    "strings": "string",
    "arr": "array",
    "arrays": "array",
    "trees": "tree",
    "bst": "tree",
    "graphs": "graph",
    "dp": "dynamic programming",
    "bs": "binary search",
    "hashmap": "hash map",
    "hashset": "hash map",
    "hash": "hash map",
    "2ptr": "two pointer",
    "two pointers": "two pointer",
    "recursion": "backtracking",
    "bitwise": "bit",
}


def normalize(text: str | None) -> str:
    """Lowercase and collapse hyphens/underscores/punctuation into single spaces."""
    if not text:
        return ""
    cleaned = re.sub(r"[^a-z0-9]+", " ", text.lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def singular_stem(word: str) -> str:
    """Simple plural stripper so 'strings' matches 'string' and 'trees' matches 'tree'."""
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    if len(word) > 3 and word.endswith("es") and word[-3] in ("s", "x", "z"):
        return word[:-2]
    if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
        return word[:-1]
    return word


def expand_related_terms(norm_query: str, words: list[str]) -> set[str]:
    """Collect related DSA phrases/synonyms matching the query or its aliases."""
    related: set[str] = set()
    candidates = [norm_query] + words + [singular_stem(w) for w in words]

    for cand in candidates:
        canonical = ALIASES.get(cand, cand)
        if canonical in RELATED_TERMS:
            related.update(RELATED_TERMS[canonical])

    # Also match if user typed part of a canonical key (e.g. "linked" -> "linked list")
    if len(norm_query) >= 4:
        for key, terms in RELATED_TERMS.items():
            if norm_query in key or key in norm_query:
                related.update(terms)

    return {normalize(t) for t in related if t}


def contains_term(text: str, term: str) -> bool:
    """Word-boundary match for short tokens ('dp', 'll', 'bs') to avoid false hits like 'hea[d p]ointer'."""
    if not text or not term:
        return False
    if len(term) <= 3:
        return re.search(rf"\b{re.escape(term)}\b", text) is not None
    return term in text


def score_problem(problem: dict, norm_query: str, words: list[str], related: set[str]) -> int:
    """Return relevance score (> 0 means match)."""
    name = normalize(problem.get("problem_name"))
    topic = normalize(problem.get("topic"))
    pattern = normalize(problem.get("pattern_name"))
    platform = normalize(problem.get("platform"))
    difficulty = normalize(problem.get("difficulty"))
    notes = normalize(problem.get("notes"))

    primary_text = f"{name} {topic} {pattern}"
    all_text = f"{primary_text} {platform} {difficulty} {notes}"

    score = 0

    # 1. Exact normalized phrase match (highest priority)
    if contains_term(name, norm_query):
        score += 100
    if contains_term(topic, norm_query) or contains_term(pattern, norm_query):
        score += 80
    if (
        contains_term(platform, norm_query)
        or contains_term(difficulty, norm_query)
        or contains_term(notes, norm_query)
    ):
        score += 40

    # 2. Individual word / singular-stem matches
    matched_words = 0
    for word in words:
        stem = singular_stem(word)
        if contains_term(primary_text, word) or contains_term(primary_text, stem):
            score += 24
            matched_words += 1
        elif contains_term(all_text, word) or contains_term(all_text, stem):
            score += 12
            matched_words += 1

    # Bonus if every query word matched somewhere
    if len(words) > 1 and matched_words == len(words):
        score += 45

    # 3. Related DSA concept / synonym matches (e.g. "linked list" -> circular/doubly)
    for term in related:
        if term == norm_query:
            continue
        if contains_term(primary_text, term):
            score += 16
        elif contains_term(all_text, term):
            score += 8

    return score


def smart_search_problems(problems: list[dict], query: str) -> list[dict]:
    """Filter and rank problems by relevance for a user search query."""
    norm_query = normalize(query)
    if not norm_query:
        return problems

    words = norm_query.split()
    related = expand_related_terms(norm_query, words)

    scored: list[tuple[int, dict]] = []
    for problem in problems:
        s = score_problem(problem, norm_query, words, related)
        if s > 0:
            scored.append((s, problem))

    # Highest relevance first; ties broken by newest solved_date then problem_id
    scored.sort(
        key=lambda item: (
            item[0],
            str(item[1].get("solved_date") or ""),
            item[1].get("problem_id") or 0
        ),
        reverse=True
    )

    return [item[1] for item in scored]
