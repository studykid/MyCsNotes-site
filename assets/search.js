/**
 * site-v2 S21: client-side note search.
 * Exposes window.CSFind.search(notes, q) and window.CSFind.terms(q).
 * Zero dependencies. Safe to load as a classic browser script.
 */
(function (global) {
  'use strict';

  var TITLE_WEIGHT = 100;
  var TOPIC_WEIGHT = 40;
  var CAT_WEIGHT = 20;
  var BODY_WEIGHT = 10;
  var EXACT_TITLE_BONUS = 50;
  var PREFIX_TITLE_BONUS = 20;

  // Each group is a set of interchangeable Chinese/English aliases.
  var ALIAS_GROUPS = [
    ['es', 'elasticsearch'],
    ['dp', '动态规划', 'dynamic programming'],
    ['query dsl', '查询语句'],
    ['mysql', 'innodb'],
    ['jvm', 'java virtual machine', 'java虚拟机', 'java 虚拟机', '虚拟机'],
    ['gc', 'garbage collection', 'garbage collector', '垃圾回收', '垃圾收集'],
    ['hash', 'hashmap', 'hash map', '哈希', '散列', '哈希表'],
    ['thread', 'threads', '线程'],
    ['process', 'processes', '进程'],
    ['lock', 'locks', '锁', '锁定'],
    ['deadlock', '死锁'],
    ['mutex', '互斥', '互斥锁'],
    ['semaphore', '信号量'],
    ['cache', 'caching', '缓存'],
    ['index', 'indexes', 'indices', '索引'],
    ['inverted index', '倒排索引'],
    ['database', 'db', '数据库'],
    ['transaction', 'transactions', '事务'],
    ['sql', 'structured query language', '结构化查询'],
    ['http', '超文本传输'],
    ['https', 'tls', 'ssl'],
    ['tcp', '传输控制协议'],
    ['udp', '用户数据报'],
    ['dns', '域名', '域名系统'],
    ['os', 'operating system', '操作系统'],
    ['cpu', '中央处理器', '处理器'],
    ['memory', 'ram', '内存'],
    ['network', 'networking', '网络'],
    ['algorithm', 'algorithms', '算法'],
    ['data structure', 'data structures', '数据结构'],
    ['stack', '栈'],
    ['queue', '队列'],
    ['tree', '树'],
    ['graph', '图'],
    ['heap', '堆'],
    ['array', 'arrays', '数组'],
    ['linked list', '链表'],
    ['sort', 'sorting', '排序'],
    ['binary search', '二分', '二分查找', '折半查找'],
    ['recursion', 'recursive', '递归'],
    ['oop', 'object oriented', '面向对象'],
    ['concurrent', 'concurrency', '并发'],
    ['parallel', 'parallelism', '并行'],
    ['pointer', 'pointers', '指针'],
    ['compiler', '编译器'],
    ['interpreter', '解释器'],
    ['bytecode', '字节码'],
    ['classloader', 'class loader', '类加载', '类加载器'],
    ['reflection', '反射'],
    ['generic', 'generics', '泛型'],
    ['collection', 'collections', '集合'],
    ['exception', 'exceptions', '异常'],
    ['io', 'input output', '输入输出'],
    ['socket', 'sockets', '套接字'],
    ['cookie', 'cookies'],
    ['session', 'sessions', '会话'],
    ['microservice', 'microservices', '微服务'],
    ['load balance', 'load balancing', '负载均衡'],
    ['message queue', 'mq', '消息队列'],
    ['container', 'docker', '容器'],
    ['kubernetes', 'k8s'],
    ['machine learning', '机器学习'],
    ['deep learning', '深度学习'],
    ['neural network', '神经网络'],
    ['attention', '注意力'],
    ['embedding', 'embeddings', '向量', '嵌入'],
    ['tokenizer', 'tokenization', '分词'],
    ['consistency', '一致性'],
    ['availability', '可用性'],
    ['cap', 'cap theorem', 'cap定理'],
    ['circuit breaker', '断路器'],
    ['bulkhead', '舱壁隔离', '舱壁'],
    ['token bucket', '令牌桶'],
    ['read replica', '读写分离'],
    ['exponential backoff', '指数退避'],
    ['idempotency', 'idempotent', '幂等', '幂等键'],
    ['connect timeout', '连接超时'],
    ['request timeout', '请求超时']
  ];

  var ALIAS_INDEX = buildAliasIndex(ALIAS_GROUPS);

  function buildAliasIndex(groups) {
    var index = Object.create(null);
    for (var i = 0; i < groups.length; i++) {
      var group = groups[i];
      var normalized = [];
      for (var j = 0; j < group.length; j++) {
        normalized.push(String(group[j]).toLowerCase());
      }
      for (var k = 0; k < normalized.length; k++) {
        index[normalized[k]] = normalized;
      }
    }
    return index;
  }

  function stripHtml(text) {
    return String(text == null ? '' : text).replace(/<[^>]*>/g, ' ');
  }

  function normalizeQuery(q) {
    return stripHtml(q).replace(/\s+/g, ' ').trim();
  }

  function tokenize(q) {
    var text = normalizeQuery(q).slice(0, 100);
    if (ALIAS_INDEX[text.toLowerCase()]) return [text];
    if (!text) return [];
    return text.split(' ').filter(Boolean);
  }

  function unique(list) {
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var key = String(item).toLowerCase();
      if (!key || seen[key]) continue;
      seen[key] = true;
      out.push(item);
    }
    return out;
  }

  function expandTerm(term) {
    var lower = String(term).toLowerCase();
    var group = ALIAS_INDEX[lower];
    if (!group) return [lower];
    return unique([lower].concat(group));
  }

  function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hasCjk(text) {
    return /[\u3400-\u9fff]/.test(text);
  }

  function fieldContains(field, term) {
    var hay = String(field == null ? '' : field).toLowerCase();
    var needle = String(term == null ? '' : term).toLowerCase();
    if (!hay || !needle) return false;
    if (hasCjk(needle) || /\s/.test(needle) || needle.length >= 4) {
      return hay.indexOf(needle) !== -1;
    }
    var re = new RegExp('(?:^|[^a-z0-9])' + escapeRegExp(needle) + '(?:$|[^a-z0-9])');
    return re.test(hay);
  }

  function fieldMatchesAny(field, expansions) {
    for (var i = 0; i < expansions.length; i++) {
      if (fieldContains(field, expansions[i])) return true;
    }
    return false;
  }

  function scoreNote(note, queryTerms) {
    var title = note && note.title;
    var topic = note && note.topic;
    var cat = note && note.cat;
    var plain = note && note.plain;
    var titleLower = String(title == null ? '' : title).toLowerCase();
    var score = 0;

    for (var i = 0; i < queryTerms.length; i++) {
      var raw = queryTerms[i];
      var expansions = expandTerm(raw);
      var matched = false;

      if (fieldMatchesAny(title, expansions)) {
        score += TITLE_WEIGHT;
        matched = true;
        if (titleLower === String(raw).toLowerCase()) score += EXACT_TITLE_BONUS;
        else if (titleLower.indexOf(String(raw).toLowerCase()) === 0) score += PREFIX_TITLE_BONUS;
      }
      if (fieldMatchesAny(topic, expansions)) {
        score += TOPIC_WEIGHT;
        matched = true;
      }
      if (fieldMatchesAny(cat, expansions)) {
        score += CAT_WEIGHT;
        matched = true;
      }
      if (fieldMatchesAny(plain, expansions)) {
        score += BODY_WEIGHT;
        matched = true;
      }
      if (!matched) return 0;
    }
    return score;
  }

  function search(notes, q) {
    if (!Array.isArray(notes)) return [];
    var queryTerms = tokenize(q);
    if (!queryTerms.length) return notes.slice();

    var ranked = [];
    for (var i = 0; i < notes.length; i++) {
      var note = notes[i];
      var score = scoreNote(note, queryTerms);
      if (score > 0) ranked.push({ note: note, score: score, index: i });
    }

    ranked.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.index - b.index;
    });

    var out = [];
    for (var j = 0; j < ranked.length; j++) out.push(ranked[j].note);
    return out;
  }

  function terms(q) {
    var queryTerms = tokenize(q);
    var out = [];
    for (var i = 0; i < queryTerms.length; i++) {
      var expansions = expandTerm(queryTerms[i]);
      out.push(queryTerms[i]);
      for (var j = 0; j < expansions.length; j++) out.push(expansions[j]);
    }
    return unique(out);
  }

  var CSFind = {
    search: search,
    terms: terms
  };

  global.CSFind = CSFind;
  if (typeof global.window !== 'undefined' && global.window) {
    global.window.CSFind = CSFind;
  }
  if (typeof window !== 'undefined') {
    window.CSFind = CSFind;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
