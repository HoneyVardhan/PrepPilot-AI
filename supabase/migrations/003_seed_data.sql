-- PrepPilot AI: Initial Curated Seed Data
-- Note: Practice profiles and questions are educational preparation materials, not official company materials.

insert into public.companies (name, slug, industry, difficulty_tier, overview, hiring_process, focus_areas, is_active)
values
  (
    'Google',
    'google',
    'Cloud & Search Systems',
    'selective',
    'Emphasizes algorithmic problem solving, clean code structure, and collaborative behavioral depth.',
    '["Online Coding Assessment", "2–3 Technical DSA Rounds", "Behavioral / Teamwork Round"]'::jsonb,
    array['Graphs & Trees', 'Dynamic Programming', 'Time Complexity', 'Structured Communication'],
    true
  ),
  (
    'Amazon',
    'amazon',
    'Cloud & E-Commerce',
    'selective',
    'Combines medium-level data structures with Leadership Principles behavioral evaluation in every round.',
    '["Online Assessment + Work Simulation", "Technical Coding Rounds", "Leadership Principles Round"]'::jsonb,
    array['Arrays & Strings', 'Trees & BFS/DFS', 'OOP Design', 'STAR Behavioral Stories'],
    true
  ),
  (
    'Stripe',
    'stripe',
    'Fintech Infrastructure',
    'selective',
    'Focuses on practical debugging, API integration fluency, clean modular code, and pragmatic trade-offs.',
    '["Practical Coding Exercise", "Debugging & Integration Round", "Architecture & Culture Fit"]'::jsonb,
    array['String Parsing', 'API Design', 'Edge-Case Testing', 'Code Maintainability'],
    true
  ),
  (
    'Atlassian',
    'atlassian',
    'Developer Collaboration SaaS',
    'moderate',
    'Evaluates clean data structure design, system modeling, and collaborative engineering values.',
    '["Coding Screen", "Data Structures & System Design", "Values & Management Interview"]'::jsonb,
    array['Hash Maps', 'Sliding Window', 'System Modeling', 'Team Collaboration'],
    true
  ),
  (
    'Razorpay',
    'razorpay',
    'Payments & Financial APIs',
    'moderate',
    'Assesses backend fundamentals, database schema thinking, DSA fluency, and product ownership.',
    '["Coding Round", "Problem Solving & Machine Coding", "CS Fundamentals & Hiring Manager"]'::jsonb,
    array['DBMS & SQL', 'OS & Concurrency', 'Arrays & Sorting', 'API Reliability'],
    true
  ),
  (
    'TCS Digital',
    'tcs-digital',
    'Enterprise IT & Consulting',
    'standard',
    'Evaluates quantitative aptitude, foundational coding in Python/Java/C++, and CS fundamentals.',
    '["NQT Aptitude + Coding Test", "Technical Interview", "HR Discussion"]'::jsonb,
    array['Aptitude & Logic', 'Strings & Arrays', 'DBMS & OOP', 'Communication Clarity'],
    true
  )
on conflict (slug) do nothing;

-- 10 Curated Python Coding Problems across all 8 required topics
insert into public.coding_questions (
  slug, title, difficulty, topic, description, constraints, sample_input, sample_output, explanation, starter_code_python, test_cases, is_active
)
values
  (
    'two-sum-indices',
    'Two Sum Indices',
    'easy',
    'arrays',
    'Given an array of integers and a target integer, find the 0-based indices of the two distinct elements that add up to the target.\n\nInput format:\nLine 1: Space-separated integers representing the array.\nLine 2: A single integer representing the target.\n\nOutput format:\nPrint the two indices separated by a space in ascending order. Assume exactly one valid pair exists.',
    array['2 <= len(nums) <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Exactly one valid solution exists'],
    E'2 7 11 15\n9',
    '0 1',
    'nums[0] + nums[1] = 2 + 7 = 9, so the indices are 0 and 1.',
    E'import sys\n\ndef two_sum(nums: list[int], target: int) -> tuple[int, int]:\n    # TODO: Return the two 0-based indices\n    pass\n\nif __name__ == "__main__":\n    lines = sys.stdin.read().strip().splitlines()\n    nums = list(map(int, lines[0].split()))\n    target = int(lines[1])\n    i, j = two_sum(nums, target)\n    print(i, j)\n',
    '[
      {"input": "2 7 11 15\n9", "expected_output": "0 1", "is_hidden": false},
      {"input": "3 2 4\n6", "expected_output": "1 2", "is_hidden": false},
      {"input": "-3 4 3 90\n0", "expected_output": "0 2", "is_hidden": true},
      {"input": "1 5 8 12 19\n20", "expected_output": "2 3", "is_hidden": true}
    ]'::jsonb,
    true
  ),
  (
    'valid-anagram-check',
    'Valid Anagram Check',
    'easy',
    'strings',
    'Given two lowercase strings s and t on separate lines, print YES if t is an anagram of s, otherwise print NO.\n\nInput format:\nLine 1: String s\nLine 2: String t',
    array['1 <= len(s), len(t) <= 5 * 10^4', 'Strings contain lowercase English letters'],
    E'listen\nsilent',
    'YES',
    'Both strings contain the exact same frequency of characters.',
    E'import sys\n\ndef is_anagram(s: str, t: str) -> bool:\n    # TODO: Return True if t is an anagram of s\n    pass\n\nif __name__ == "__main__":\n    lines = sys.stdin.read().splitlines()\n    s = lines[0].strip()\n    t = lines[1].strip()\n    print("YES" if is_anagram(s, t) else "NO")\n',
    '[
      {"input": "listen\nsilent", "expected_output": "YES", "is_hidden": false},
      {"input": "rat\ncar", "expected_output": "NO", "is_hidden": false},
      {"input": "anagram\nnagaram", "expected_output": "YES", "is_hidden": true},
      {"input": "ab\na", "expected_output": "NO", "is_hidden": true}
    ]'::jsonb,
    true
  ),
  (
    'binary-search-rotated',
    'Search in Rotated Sorted Array',
    'medium',
    'searching',
    'You are given a rotated sorted array of distinct integers and a target integer. Print the 0-based index of target if found, otherwise print -1. Your algorithm should run in O(log n) time.\n\nInput format:\nLine 1: Space-separated integers.\nLine 2: Target integer.',
    array['1 <= len(nums) <= 10^4', 'All values in nums are distinct'],
    E'4 5 6 7 0 1 2\n0',
    '4',
    '0 is located at index 4 in the rotated array.',
    E'import sys\n\ndef search_rotated(nums: list[int], target: int) -> int:\n    # TODO: Implement O(log n) binary search\n    return -1\n\nif __name__ == "__main__":\n    lines = sys.stdin.read().strip().splitlines()\n    nums = list(map(int, lines[0].split()))\n    target = int(lines[1])\n    print(search_rotated(nums, target))\n',
    '[
      {"input": "4 5 6 7 0 1 2\n0", "expected_output": "4", "is_hidden": false},
      {"input": "4 5 6 7 0 1 2\n3", "expected_output": "-1", "is_hidden": false},
      {"input": "1\n1", "expected_output": "0", "is_hidden": true},
      {"input": "6 7 8 1 2 3 4 5\n8", "expected_output": "2", "is_hidden": true}
    ]'::jsonb,
    true
  ),
  (
    'merge-overlapping-intervals',
    'Merge Overlapping Intervals',
    'medium',
    'sorting',
    'Given n intervals [start, end], merge all overlapping intervals and print the resulting sorted intervals.\n\nInput format:\nLine 1: Integer n.\nNext n lines: Two space-separated integers start end.\n\nOutput format:\nPrint each merged interval on its own line as "start end".',
    array['1 <= n <= 10^4', '0 <= start <= end <= 10^5'],
    E'4\n1 3\n2 6\n8 10\n15 18',
    E'1 6\n8 10\n15 18',
    'Intervals [1, 3] and [2, 6] overlap and merge into [1, 6].',
    E'import sys\n\ndef merge_intervals(intervals: list[list[int]]) -> list[list[int]]:\n    # TODO: Sort and merge overlapping intervals\n    return []\n\nif __name__ == "__main__":\n    lines = [l.strip() for l in sys.stdin.read().strip().splitlines() if l.strip()]\n    n = int(lines[0])\n    intervals = [list(map(int, lines[i + 1].split())) for i in range(n)]\n    for s, e in merge_intervals(intervals):\n        print(s, e)\n',
    '[
      {"input": "4\n1 3\n2 6\n8 10\n15 18", "expected_output": "1 6\n8 10\n15 18", "is_hidden": false},
      {"input": "2\n1 4\n4 5", "expected_output": "1 5", "is_hidden": false},
      {"input": "3\n6 8\n1 9\n2 4", "expected_output": "1 9", "is_hidden": true}
    ]'::jsonb,
    true
  ),
  (
    'generate-balanced-parentheses',
    'Generate Balanced Parentheses',
    'medium',
    'recursion',
    'Given an integer n, generate all combinations of n pairs of well-formed parentheses in lexicographical order (using "(" before ")").\n\nInput format:\nSingle integer n.\n\nOutput format:\nPrint each valid string on a new line.',
    array['1 <= n <= 7'],
    '2',
    E'(())\n()()',
    'For n = 2, the two balanced strings are (()) and ()().',
    E'import sys\n\ndef generate_parentheses(n: int) -> list[str]:\n    # TODO: Use backtracking to generate valid combinations\n    return []\n\nif __name__ == "__main__":\n    n = int(sys.stdin.read().strip())\n    for item in generate_parentheses(n):\n        print(item)\n',
    '[
      {"input": "1", "expected_output": "()", "is_hidden": false},
      {"input": "2", "expected_output": "(())\n()()", "is_hidden": false},
      {"input": "3", "expected_output": "((()))\n(()())\n(())()\n()(())\n()()()", "is_hidden": true}
    ]'::jsonb,
    true
  ),
  (
    'reverse-k-group-list',
    'Reverse Linked List in Groups of K',
    'hard',
    'linked_lists',
    'Given a singly linked list represented as space-separated integers and an integer k, reverse the nodes of the list k at a time and print the resulting list. If the number of remaining nodes is less than k, leave them in their original order.\n\nInput format:\nLine 1: Space-separated integers.\nLine 2: Integer k.',
    array['1 <= length <= 5000', '1 <= k <= length'],
    E'1 2 3 4 5\n2',
    '2 1 4 3 5',
    'Groups of size 2 are [1,2] -> [2,1] and [3,4] -> [4,3]. Node 5 remains unchanged.',
    E'import sys\n\nclass Node:\n    def __init__(self, val, nxt=None):\n        self.val = val\n        self.next = nxt\n\ndef reverse_k_group(head: Node | None, k: int) -> Node | None:\n    # TODO: Reverse linked list nodes in groups of k\n    return head\n\nif __name__ == "__main__":\n    lines = sys.stdin.read().strip().splitlines()\n    vals = list(map(int, lines[0].split()))\n    k = int(lines[1])\n    dummy = Node(0)\n    cur = dummy\n    for v in vals:\n        cur.next = Node(v)\n        cur = cur.next\n    head = reverse_k_group(dummy.next, k)\n    out = []\n    while head:\n        out.append(str(head.val))\n        head = head.next\n    print(" ".join(out))\n',
    '[
      {"input": "1 2 3 4 5\n2", "expected_output": "2 1 4 3 5", "is_hidden": false},
      {"input": "1 2 3 4 5\n3", "expected_output": "3 2 1 4 5", "is_hidden": false},
      {"input": "10 20 30 40\n4", "expected_output": "40 30 20 10", "is_hidden": true}
    ]'::jsonb,
    true
  ),
  (
    'binary-tree-level-order',
    'Binary Tree Level Order Traversal',
    'medium',
    'trees',
    'Given a binary tree serialized in level-order where "null" represents an absent node, print its level-order traversal with one level per line.\n\nInput format:\nLine 1: Space-separated node values and "null" tokens.\n\nOutput format:\nEach level on a new line, values separated by single spaces.',
    array['1 <= nodes <= 2000', 'Root is guaranteed non-null'],
    '3 9 20 null null 15 7',
    E'3\n9 20\n15 7',
    'Level 0 has 3, Level 1 has 9 and 20, Level 2 has 15 and 7.',
    E'import sys\nfrom collections import deque\n\nclass TreeNode:\n    def __init__(self, val):\n        self.val = val\n        self.left = None\n        self.right = None\n\ndef level_order(root: TreeNode | None) -> list[list[int]]:\n    # TODO: Return level-order traversal\n    return []\n\nif __name__ == "__main__":\n    tokens = sys.stdin.read().strip().split()\n    if tokens and tokens[0] != "null":\n        root = TreeNode(int(tokens[0]))\n        q = deque([root])\n        idx = 1\n        while q and idx < len(tokens):\n            node = q.popleft()\n            if idx < len(tokens) and tokens[idx] != "null":\n                node.left = TreeNode(int(tokens[idx]))\n                q.append(node.left)\n            idx += 1\n            if idx < len(tokens) and tokens[idx] != "null":\n                node.right = TreeNode(int(tokens[idx]))\n                q.append(node.right)\n            idx += 1\n        for level in level_order(root):\n            print(" ".join(map(str, level)))\n',
    '[
      {"input": "3 9 20 null null 15 7", "expected_output": "3\n9 20\n15 7", "is_hidden": false},
      {"input": "1", "expected_output": "1", "is_hidden": false},
      {"input": "1 2 3 4 null null 5", "expected_output": "1\n2 3\n4 5", "is_hidden": true}
    ]'::jsonb,
    true
  ),
  (
    'climbing-stairs-ways',
    'Climbing Stairs',
    'easy',
    'dynamic_programming',
    'You are climbing a staircase with n steps. Each time you can either climb 1 or 2 steps. Print the number of distinct ways to reach the top.\n\nInput format:\nSingle integer n.',
    array['1 <= n <= 45'],
    '5',
    '8',
    'There are 8 distinct ways to climb 5 stairs.',
    E'import sys\n\ndef climb_stairs(n: int) -> int:\n    # TODO: Compute distinct ways using DP\n    return 0\n\nif __name__ == "__main__":\n    n = int(sys.stdin.read().strip())\n    print(climb_stairs(n))\n',
    '[
      {"input": "2", "expected_output": "2", "is_hidden": false},
      {"input": "5", "expected_output": "8", "is_hidden": false},
      {"input": "10", "expected_output": "89", "is_hidden": true},
      {"input": "1", "expected_output": "1", "is_hidden": true}
    ]'::jsonb,
    true
  ),
  (
    'maximum-subarray-kadane',
    'Maximum Subarray Sum',
    'easy',
    'arrays',
    'Given a non-empty array of integers, find the contiguous subarray with the largest sum and print that maximum sum.\n\nInput format:\nSpace-separated integers.',
    array['1 <= len(nums) <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    '-2 1 -3 4 -1 2 1 -5 4',
    '6',
    'The subarray [4, -1, 2, 1] has the largest sum 6.',
    E'import sys\n\ndef max_subarray(nums: list[int]) -> int:\n    # TODO: Implement Kadane''s algorithm\n    return 0\n\nif __name__ == "__main__":\n    nums = list(map(int, sys.stdin.read().strip().split()))\n    print(max_subarray(nums))\n',
    '[
      {"input": "-2 1 -3 4 -1 2 1 -5 4", "expected_output": "6", "is_hidden": false},
      {"input": "1", "expected_output": "1", "is_hidden": false},
      {"input": "-5 -2 -9", "expected_output": "-2", "is_hidden": true}
    ]'::jsonb,
    true
  ),
  (
    'coin-change-minimum',
    'Coin Change Minimum Coins',
    'hard',
    'dynamic_programming',
    'Given coin denominations and a target amount, print the fewest number of coins needed to make up that amount. If it is impossible, print -1.\n\nInput format:\nLine 1: Space-separated integer coin denominations.\nLine 2: Target integer amount.',
    array['1 <= len(coins) <= 12', '0 <= amount <= 10^4'],
    E'1 2 5\n11',
    '3',
    '11 = 5 + 5 + 1, requiring 3 coins.',
    E'import sys\n\ndef min_coins(coins: list[int], amount: int) -> int:\n    # TODO: Return minimum coins or -1\n    return -1\n\nif __name__ == "__main__":\n    lines = sys.stdin.read().strip().splitlines()\n    coins = list(map(int, lines[0].split()))\n    amount = int(lines[1])\n    print(min_coins(coins, amount))\n',
    '[
      {"input": "1 2 5\n11", "expected_output": "3", "is_hidden": false},
      {"input": "2\n3", "expected_output": "-1", "is_hidden": false},
      {"input": "1 3 4\n6", "expected_output": "2", "is_hidden": true},
      {"input": "1\n0", "expected_output": "0", "is_hidden": true}
    ]'::jsonb,
    true
  )
on conflict (slug) do nothing;

-- Baseline curated interview practice questions (managed via Admin Console)
insert into public.interview_question_bank (category, difficulty, role_tag, question_text, expected_focus, is_active)
values
  (
    'technical',
    'medium',
    'Software Engineer',
    'Explain how hash collisions are handled in hash tables and compare chaining with open addressing in terms of cache locality and worst-case lookup.',
    'Time complexity O(1) average vs O(n) worst case, load factor, resizing, memory layout.',
    true
  ),
  (
    'technical',
    'medium',
    'Backend Developer',
    'When designing a REST API endpoint for submitting assignments or payments, how do you guarantee idempotency across retries?',
    'Idempotency keys, database unique constraints, atomic transactions, status caching.',
    true
  ),
  (
    'behavioral',
    'medium',
    'Software Engineer',
    'Describe a time a technical decision or project assumption turned out to be wrong. How did you detect it and what did you change?',
    'STAR structure, ownership without blame, root-cause thinking, measurable outcome.',
    true
  ),
  (
    'hr',
    'easy',
    'Software Engineer',
    'What criteria matter most to you when choosing your first full-time engineering team, and how have your projects prepared you for it?',
    'Clarity of motivation, alignment with learning/impact, concrete project evidence.',
    true
  ),
  (
    'company_specific',
    'hard',
    'Full-Stack Developer',
    'Suppose a live user-facing dashboard takes 4 seconds to load on first render. Walk through how you would profile and systematically optimize both backend queries and frontend rendering.',
    'Database indexing, N+1 elimination, caching/streaming, bundle splitting, avoiding client waterfalls.',
    true
  );
