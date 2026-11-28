# External-link report

Generated 2026-11-28 by `bun run audit:links`
(`scripts/audit-links.ts`). Not part of `verify`: it needs the network, and the
Wayback Machine is slow and rate-limited. Regenerate it rather than trusting a
stale copy.

**Dated snapshot:** this run covered the 30 posts in the tree that morning. The
five demo posts were removed in the credibility pass later that day, so the
site now ships 25; regenerate before relying on the counts below.

- 64 external links across 30 posts
- 13 of them are Wayback-wrapped (0 wrap an original that still answers, 13 wrap one that does not, 0 malformed)
- 15 links did not answer

A note on the "ok" column: it is the HTTP status, so a page that returns 200
with a "this video is unavailable" body (the usual YouTube case) counts as ok.
Dead pages that answer 404/410, time out, or cannot be reached are the ones this
report can prove.

## Wayback-wrapped links

| Post | Archived link | Archive | Original | Original | Verdict |
| --- | --- | --- | --- | --- | --- |
| `a-new-aclevo-the-may-update` | <https://web.archive.org/web/20210618182732im_/https://aclevo.xyz/blog/storage/app/media/Blog/Aclevo2019Logo-4.png> | 404 | <https://aclevo.xyz/blog/storage/app/media/Blog/Aclevo2019Logo-4.png> | error (TypeError) | original is gone: keep the archived copy |
| `a-new-aclevo-the-may-update` | <https://web.archive.org/web/20210618182732im_/https://aclevo.xyz/blog/storage/app/media/Blog/Screenshot_20190525_210525.png> | 404 | <https://aclevo.xyz/blog/storage/app/media/Blog/Screenshot_20190525_210525.png> | error (TypeError) | original is gone: keep the archived copy |
| `a-new-aclevo-the-may-update` | <https://web.archive.org/web/20210618182732im_/https://aclevo.xyz/blog/storage/app/media/Blog/CurrentAclevoVideos.png> | 404 | <https://aclevo.xyz/blog/storage/app/media/Blog/CurrentAclevoVideos.png> | error (TypeError) | original is gone: keep the archived copy |
| `aclevo-live-more-the-august-update` | <https://web.archive.org/web/20210618183240/https://aclevo.xyz/blog/contact.html> | 404 | <https://aclevo.xyz/blog/contact.html> | error (TypeError) | original is gone: keep the archived copy |
| `aclevo-live-more-the-august-update` | <https://web.archive.org/web/20210618183240/https://github.com/Aclevo/SuperNova> | 404 | <https://github.com/Aclevo/SuperNova> | 404 | original is gone: keep the archived copy |
| `arch-linux-experiments-1-removing-pacman` | <https://web.archive.org/web/20210618172724/https://aclevo.xyz/blog/arch-gentoo-and-linux-from-scratch-an-experience-with-the-three-most-challenging-nix-oses/index.html> | 404 | <https://aclevo.xyz/blog/arch-gentoo-and-linux-from-scratch-an-experience-with-the-three-most-challenging-nix-oses/index.html> | error (TypeError) | original is gone: keep the archived copy |
| `cobweb-development-aclevo-brand-merger-agreement` | <https://web.archive.org/web/20220625013017/https://cobweb-aclevo.org/blog/2/> | 200 | <https://cobweb-aclevo.org/blog/2/> | error (TypeError) | original is gone: keep the archived copy |
| `discord-and-their-new-policies-how-they-affect-you` | <https://web.archive.org/web/20210618170829/https://support.discordapp.com/hc/en-us/articles/115000083792> | 404 | <https://support.discordapp.com/hc/en-us/articles/115000083792> | 404 | original is gone: keep the archived copy |
| `discord-and-their-new-policies-how-they-affect-you` | <https://web.archive.org/web/20210618170829/http://optout.aboutads.info/#/> | 200 | <http://optout.aboutads.info/#/> | 429 | original is gone: keep the archived copy |
| `ensuring-software-remains-free-the-gpl-license` | <https://web.archive.org/web/20220625022843/https://cobweb-aclevo.org/blog/3/> | 200 | <https://cobweb-aclevo.org/blog/3/> | error (TypeError) | original is gone: keep the archived copy |
| `how-to-be-anonymous-online-using-a-vpn` | <https://web.archive.org/web/20210618181555/https://addons.mozilla.org/en-US/firefox...le-webrtc/> | error (TypeError) | <https://addons.mozilla.org/en-US/firefox...le-webrtc/> | 404 | original is gone: keep the archived copy |
| `is-neverware-cloudready-for-your-laptop` | <https://web.archive.org/web/20210618185926/http://guide.neverware.com/> | 200 | <http://guide.neverware.com/> | 404 | original is gone: keep the archived copy |
| `is-neverware-cloudready-for-your-laptop` | <https://web.archive.org/web/20210618185926/https://guide.neverware.com/supported-devices/> | 200 | <https://guide.neverware.com/supported-devices/> | 404 | original is gone: keep the archived copy |

## Direct external links

| Post | Link | Status |
| --- | --- | --- |
| `a-new-aclevo-the-may-update` | <https://material.io/design/color> | 200 |
| `a-new-aclevo-the-may-update` | <https://www.1001fonts.com/ostrich-sans-font.html> | 200 |
| `a-new-aclevo-the-may-update` | <https://www.1001fonts.com/coda-font.html> | 200 |
| `aclevo-live-more-the-august-update` | <https://aclevo.com> | 200 |
| `aclevo-live-more-the-august-update` | <https://youtube.com/@AclevoReal> | 200 |
| `arch-linux-experiments-1-removing-pacman` | <https://bbs.archlinux.org/viewtopic.php?id=241213> | 200 |
| `arch-linux-experiments-1-removing-pacman` | <https://bbs.archlinux.org/viewtopic.php?id=62968> | 200 |
| `arch-linux-experiments-1-removing-pacman` | <https://wiki.archlinux.org/index.php/Pacman#Pacman_crashes_during_an_upgrade> | 200 |
| `arch-linux-experiments-1-removing-pacman` | <https://wiki.archlinux.org/index.php/Pacman#Manually_reinstalling_pacman> | 200 |
| `arch-linux-experiments-1-removing-pacman` | <https://repo.manjaro.org/> | 200 |
| `baylandia-trailer-minecraft-town-by-scythal` | <https://www.youtube.com/watch?v=OuNC0RsBEM> | 200 |
| `baylandia-trailer-minecraft-town-by-scythal` | <https://www.youtube.com/watch?v=O-uNC0RsBEM> | 200 |
| `blogging-with-a-static-blog-static-vs-dynamic-websites` | <https://neocities.org> | 200 |
| `blogging-with-a-static-blog-static-vs-dynamic-websites` | <https://www.smashingmagazine.com/2015/11/static-website-generators-jekyll-middleman-roots-hugo-review/> | 200 |
| `blogging-with-a-static-blog-static-vs-dynamic-websites` | <https://www.maketecheasier.com/best-static-website-cms/> | 200 |
| `blogging-with-a-static-blog-static-vs-dynamic-websites` | <https://www.netlify.com> | 200 |
| `cobweb-development-aclevo-brand-merger-agreement` | <https://cobweb-aclevo.org> | error (TypeError) |
| `discord-and-their-new-policies-how-they-affect-you` | <https://blog.discordapp.com/safety-boost-part-two-7b9069428437> | 200 |
| `discord-and-their-new-policies-how-they-affect-you` | <https://support.discord.com> | 200 |
| `discord-and-their-new-policies-how-they-affect-you` | <https://discordapp.com/privacy?next> | 200 |
| `discord-and-their-new-policies-how-they-affect-you` | <http://optout.networkadvertising.org/#/> | 200 |
| `discord-and-their-new-policies-how-they-affect-you` | <http://discord.com/privacy> | 200 |
| `discord-and-their-new-policies-how-they-affect-you` | <http://discord.com/terms> | 200 |
| `discord-and-their-new-policies-how-they-affect-you` | <https://support.discordapp.com/> | 200 |
| `discord-and-their-new-policies-how-they-affect-you` | <https://discordapp.com/guidelines> | 200 |
| `ensuring-software-remains-free-the-gpl-license` | <https://opensource.org/license/gpl-3-0> | 200 |
| `ensuring-software-remains-free-the-gpl-license` | <https://opensource.org/license/MIT> | 200 |
| `freeoffice-suite-review` | <https://www.youtube.com/watch?v=Qh4ODF5TiRo> | 200 |
| `freeoffice-suite-review` | <https://www.youtube.com/watch?v=A1uvuFBlkQ0&pp=ygUXV1BTIE9mZmljZSBTdWl0ZSBBY2xldm8%3D> | 200 |
| `freeoffice-suite-review` | <https://www.freeoffice.com/en/> | 200 |
| `freeoffice-suite-review` | <https://manjaro.org/> | 200 |
| `game-review-final-fantasy-xv-first-impressions` | <https://finalfantasyxv.squareenixgames.com/> | error (TypeError) |
| `game-review-final-fantasy-xv-first-impressions` | <https://finalfantasyxv.square-enix-games.com/> | 200 |
| `how-to-be-anonymous-online-using-a-vpn` | <https://en.wikipedia.org/wiki/Five_Eyes> | 200 |
| `how-to-be-anonymous-online-using-a-vpn` | <https://securevpn.to/> | 200 |
| `how-to-be-anonymous-online-using-a-vpn` | <https://thatoneprivacysite.net/> | 200 |
| `how-to-be-anonymous-online-using-a-vpn` | <https://hola.org/> | 200 |
| `how-to-be-anonymous-online-using-a-vpn` | <http://www.pcworld.com/article/2928340/ultra-popular-hola-vpn-extension-sold-your-bandwidth-for-use-in-a-botnet-attack.html> | 200 |
| `how-to-remove-your-facebook-why-you-should` | <https://np.reddit.com/r/AntiFacebook/wiki/index> | 200 |
| `how-to-remove-your-facebook-why-you-should` | <http://www.facebook.com/help/delete_account> | 200 |
| `landys-farm-the-trailer` | <https://www.youtube.com/watch?v=Ox0yJ8N3eCw> | 200 |
| `lateralgm-an-open-source-alternative-to-gamemaker` | <https://github.com/enigma-dev/enigma-dev> | 200 |
| `maplestory-2-game-review` | <http://maplestory2.nexon.net/> | error (TypeError) |
| `mario-kart-tour-review` | <https://play.google.com/store/apps/details?id=com.nintendo.zaka> | 200 |
| `mario-kart-tour-review` | <https://faq.mariokarttour.com/hc/en-us/articles/4409262983321-Can-I-play-Mario-Kart-Tour-for-free-#> | 404 |
| `mario-kart-tour-review` | <https://faq.mariokarttour.com/hc/en-us/articles/4409314447257-What-can-I-do-with-rubies-#> | 404 |
| `super-smash-bros-ultimate-review` | <https://www.ign.com/wikis/super-smash-bros-ultimate/Characters_and_Roster> | 200 |
| `vegan-dairy-free-oreo-milkshake-ice-cream-optional` | <https://www.instacart.com/landing?product_id=42983> | 200 |
| `vegan-dairy-free-oreo-milkshake-ice-cream-optional` | <https://www.oreo.com/oreo-cookies> | 404 |
| `vegan-dairy-free-oreo-milkshake-ice-cream-optional` | <https://www.amazon.com/HERSHEYS-034000003129-Chocolate-Syrup-24oz/dp/B000PYG3X4> | 200 |
| `what-is-aclevo-in-2021` | <https://aclevo.com/blog> | 404 |

## Broken, by status

| Post | Link | Status |
| --- | --- | --- |
| `a-new-aclevo-the-may-update` | <https://web.archive.org/web/20210618182732im_/https://aclevo.xyz/blog/storage/app/media/Blog/Aclevo2019Logo-4.png> | 404 |
| `a-new-aclevo-the-may-update` | <https://web.archive.org/web/20210618182732im_/https://aclevo.xyz/blog/storage/app/media/Blog/Screenshot_20190525_210525.png> | 404 |
| `a-new-aclevo-the-may-update` | <https://web.archive.org/web/20210618182732im_/https://aclevo.xyz/blog/storage/app/media/Blog/CurrentAclevoVideos.png> | 404 |
| `aclevo-live-more-the-august-update` | <https://web.archive.org/web/20210618183240/https://aclevo.xyz/blog/contact.html> | 404 |
| `aclevo-live-more-the-august-update` | <https://web.archive.org/web/20210618183240/https://github.com/Aclevo/SuperNova> | 404 |
| `arch-linux-experiments-1-removing-pacman` | <https://web.archive.org/web/20210618172724/https://aclevo.xyz/blog/arch-gentoo-and-linux-from-scratch-an-experience-with-the-three-most-challenging-nix-oses/index.html> | 404 |
| `cobweb-development-aclevo-brand-merger-agreement` | <https://cobweb-aclevo.org> | error (TypeError) |
| `discord-and-their-new-policies-how-they-affect-you` | <https://web.archive.org/web/20210618170829/https://support.discordapp.com/hc/en-us/articles/115000083792> | 404 |
| `game-review-final-fantasy-xv-first-impressions` | <https://finalfantasyxv.squareenixgames.com/> | error (TypeError) |
| `how-to-be-anonymous-online-using-a-vpn` | <https://web.archive.org/web/20210618181555/https://addons.mozilla.org/en-US/firefox...le-webrtc/> | error (TypeError) |
| `maplestory-2-game-review` | <http://maplestory2.nexon.net/> | error (TypeError) |
| `mario-kart-tour-review` | <https://faq.mariokarttour.com/hc/en-us/articles/4409262983321-Can-I-play-Mario-Kart-Tour-for-free-#> | 404 |
| `mario-kart-tour-review` | <https://faq.mariokarttour.com/hc/en-us/articles/4409314447257-What-can-I-do-with-rubies-#> | 404 |
| `vegan-dairy-free-oreo-milkshake-ice-cream-optional` | <https://www.oreo.com/oreo-cookies> | 404 |
| `what-is-aclevo-in-2021` | <https://aclevo.com/blog> | 404 |
