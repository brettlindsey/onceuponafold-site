#!/usr/bin/env python3
"""Puts the shared words into each design: src/<n>/home.html + one page layout -> <n>/index.html, privacy.html, support.html.
The bookshelf, Coming soon block, privacy words and support answers are copied from the live site, so all 8 designs say
exactly what is true today and automation/ can keep updating whichever one Brett picks."""
import re, os, sys, glob, shutil
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LIVE = os.path.dirname(D)
live = open(LIVE + '/index.html', encoding='utf-8').read()
TWIST = {  # one line per book, from the App Store description; the voice clip is the app's own recording
 'The Three Little Pigs': ('The wolf ends up asking for a house of his own.', 'wolf-house', 'Hear the wolf'),
 'Jack and the Beanstalk': ('A giant who just wants some peace and quiet.', 'giant-peace', 'Hear the giant'),
 'Goldilocks and the Three Bears': ('A tiny food critic with a very serious notebook.', 'goldi-five', 'Hear Goldilocks'),
 'Little Red Riding Hood': ('Grandma is far too clever for the wolf.', 'wolf-cookies', 'Hear the wolf'),
 'The Gingerbread Man': ('Why is everyone chasing him? He forgot his smile.', 'ginger-run', 'Hear him run'),
 'The Three Billy Goats Gruff': ('Trip-trap! The troll only wants a quiet nap.', 'troll-nap', 'Hear the troll'),
 'The Princess and the Pea': ('Twenty mattresses, one tiny pea, no sleep at all.', 'princess-boulder', 'Hear the princess'),
 'The Tortoise and the Hare': ('Slow and steady, and a hare who learns to slow down.', 'hare-nap', 'Hear the hare'),
 'Ten Stars Over the Neem Tree': ('Kabir and Papa count ten stars to sleep.', 'kabir-five', 'Hear Kabir'),
 'The Chicken Who Laid a Cupcake': ('Surprise after surprise, then an ordinary egg.', 'teta-never', 'Hear Teta'),
}
books = re.findall(r'<article class="book" style="--cloth:(#\w+)">(<span class="tag">\w+</span>)?<h3>(.*?)</h3><img src="([^"?]+)[^"]*" alt="([^"]*)"></article>', live)
assert len(books) == 10, len(books)
def shelf():
    out = []
    for i, (cloth, tag, title, img, alt) in enumerate(books):
        t, clip, label = TWIST[title]
        big = img.split('/')[-1]
        out.append(f'<article class="book" style="--cloth:{cloth};--i:{i}" data-in>{tag}<div class="cover"><img src="../assets/chars/{big}" alt="{alt}" loading="lazy"></div>'
                   f'<h3>{title}</h3><p class="twist">{t}</p><button class="hear" type="button" data-say="{clip}" aria-pressed="false"><i aria-hidden="true"></i>{label}</button></article>')
    out.append('<article class="book soon" hidden><p>More books<br>on the way</p></article>')
    return '\n      '.join(out)
soon = re.search(r'<!-- coming-soon:start -->.*?<!-- coming-soon:end -->', live, re.S).group(0).replace('assets/chars/', '../assets/chars/')
def words(name):
    s = open(f'{LIVE}/{name}.html', encoding='utf-8').read()
    return re.search(r'<main class="page wide">\s*<section>(.*?)</section>', s, re.S).group(1)
privacy = re.sub(r'\s*<h2>Privacy Policy</h2>', '', words('privacy'))
support = re.sub(r'\s*<h2>Support</h2>', '', words('support'))
support = re.sub(r'<dt>(.*?)</dt>\s*<dd>(.*?)</dd>', r'<details><summary>\1</summary><p>\2</p></details>', support, flags=re.S).replace('<dl>', '<div class="faq">').replace('</dl>', '</div>')
I = '<svg viewBox="0 0 24 24" aria-hidden="true">'
SOCIAL = ('<span class="social"><a href="https://www.instagram.com/onceuponafold" rel="noopener" aria-label="Instagram">'+I+'<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg></a>'
 '<a href="https://www.tiktok.com/@onceuponafold.com" rel="noopener" aria-label="TikTok">'+I+'<path fill="currentColor" d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9a6.3 6.3 0 1 0 5.3 6.2V8.6a8 8 0 0 0 4.7 1.5V6.8a4.7 4.7 0 0 1-4.7-4.8Z"/></svg></a>'
 '<a href="https://x.com/OnceUponaFold" rel="noopener" aria-label="X">'+I+'<path fill="currentColor" d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg></a></span>')
FOOT = ('<footer class="foot"><div class="wrap"><nav aria-label="Footer"><a href="index.html">Home</a><a href="support.html">Support</a><a href="privacy.html">Privacy</a><a data-mail href="support.html">Email us</a></nav>'
 + SOCIAL + '<p><span>© 2026 Once Upon a Fold.</span> <span data-visits hidden><span data-count></span> visits so far.</span> Apple, the Apple logo, iPhone and iPad are trademarks of Apple Inc. App Store is a service mark of Apple Inc.</p></div></footer>')
BADGE = '<a class="badge" href="https://apps.apple.com/app/id6826041039"><img src="../assets/app-store-badge.png" alt="Download on the App Store" width="181" height="54"></a>'
VIDEO = ('<dialog class="player" id="player" aria-label="30-second preview"><form method="dialog"><button>Close</button></form><video controls playsinline preload="none" poster="../assets/video/once-upon-a-fold-duo-poster.jpg" width="1280" height="590">'
 '<source src="../assets/video/once-upon-a-fold-duo.mp4" type="video/mp4"></video></dialog>')
LANGS = ('<ul class="flags">' + ''.join(f'<li><button type="button" data-say="once-{c}" aria-pressed="false" lang="{c}"><strong>{h}</strong><span>{n}</span></button></li>' for c, h, n in
 [('en','Hello!','English'),('es','¡Hola!','Español'),('fr','Bonjour !','Français'),('de','Hallo!','Deutsch'),('ja','こんにちは','日本語')]) + '</ul>')
FONTS = {
 1: 'Young+Serif&family=Crimson+Pro:ital,wght@0,400;0,600;1,400', 2: 'Grandstander:wght@600;800&family=Figtree:wght@400;500;700',
 3: 'Corben:wght@400;700&family=Alegreya+Sans:ital,wght@0,400;0,500;0,700;1,500', 4: 'Rosarivo:ital@0;1&family=Mulish:wght@400;600',
 5: 'Bowlby+One&family=Karla:wght@400;600;800', 6: 'Rethink+Sans:wght@400;500;600;700;800',
 7: 'Yeseva+One&family=Alegreya:ital,wght@0,400;0,500;0,700;1,500', 8: 'Cabin+Sketch:wght@400;700&family=Andika:ital,wght@0,400;0,700;1,400'}
# With scripts off the pinned scenes become an ordinary page: every word, the badge and the books stay readable.
NOJS = {
 1: '.track,.stage{height:auto;position:static}.stage{padding:90px 0 50px}.says{position:relative;inset:auto;pointer-events:auto}.say{grid-area:auto;pointer-events:auto;opacity:1;transform:none;margin-bottom:40px}.scene,.turn{display:none}',
 2: '.climb,.sky{height:auto;position:static}.sky{padding:90px 0 40px}.stop{position:static;padding:0 20px 40px!important;color:var(--ink)!important}',
 3: '.course,.view{height:auto;position:static}.view{padding:90px 0 40px}.sign{position:relative;inset:auto;pointer-events:auto;padding:0 20px 40px}.miles{display:none}',
 6: '.unfold,.stage{height:auto;min-height:0;position:static}.stage{padding:100px 20px 40px}.first,.second{position:static;visibility:visible;translate:none;width:auto;margin-bottom:40px}.page{display:none}.say span{color:inherit}',
 7: '.street{height:100svh}.room{margin-top:0}.book .cover>img{transform:none;opacity:1}.book h3{position:static;width:auto;height:auto;clip-path:none;color:#FFF3D8}',
 8: '.sketch,.sheet{height:auto;min-height:0;position:static}.sheet{padding:90px 20px 40px}.cap{position:relative;inset:auto;opacity:1;pointer-events:auto;transform:none;width:auto;margin-bottom:40px}.pencil,.scene{display:none}'}
def page(n, title, desc, body, cls=''):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="noindex">
<link rel="icon" href="../assets/app-favicon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family={FONTS[n]}&display=swap">
<link rel="stylesheet" href="../assets/kit.css">
<link rel="stylesheet" href="style.css">
<noscript><style>.hear,.lull,[data-say] i{{display:none!important}}button[data-say]{{cursor:default}}{NOJS.get(n, '')}</style></noscript>
</head>
<body class="{cls}">
<a class="skip" href="#main">Skip to the page</a>
{body}
</body>
</html>
'''
def fill(s):
    s = s.replace('<a class="logo" href="index.html">', '<a class="logo" href="index.html" aria-label="Once Upon a Fold">')
    for k, v in {'BOOKS': shelf(), 'SOON': soon, 'FOOT': FOOT, 'BADGE': BADGE, 'VIDEO': VIDEO, 'LANGS': LANGS, 'SOCIAL': SOCIAL}.items(): s = s.replace('{{'+k+'}}', v)
    return s
for n in [int(x) for x in sys.argv[1:]] or range(1, 9):
    S = f'{D}/src/{n}/'
    if not os.path.exists(S + 'home.html'): continue
    out = f'{D}/{n}/'; os.makedirs(out, exist_ok=True)
    home = open(S + 'home.html', encoding='utf-8').read(); head = open(S + 'page-head.html', encoding='utf-8').read()
    open(out + 'index.html', 'w', encoding='utf-8').write(page(n, 'Once Upon a Fold', 'Pop-up fairy tales that come alive, read aloud by a full voice cast. Made for iPhone Duo, lovely on every iPhone and iPad.', fill(home), 'home'))
    for name, title, lead, txt in (('privacy', 'Privacy Policy', 'Once Upon a Fold collects no data. Everything stays on your device.', privacy), ('support', 'Support', 'Help and contact for Once Upon a Fold.', support)):
        body = head.replace('{{TITLE}}', title).replace('{{NAME}}', name) + f'<main id="main" class="doc {name}"><div class="wrap">{txt}</div></main>' + FOOT + '<script src="../assets/kit.js"></script>'
        open(out + name + '.html', 'w', encoding='utf-8').write(page(n, f'{title} · Once Upon a Fold', lead, fill(body), 'sub ' + name))
    for f in ('style.css', 'app.js'):
        if os.path.exists(S + f): shutil.copy(S + f, out + f)
    print('built', n)
