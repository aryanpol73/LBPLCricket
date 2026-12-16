# Proof: existing tables before and after the Season 4 work

Before: 2026-12-16 17:17 UTC. After: 2026-12-16 17:30 UTC. Checksum = md5 of every row of the table.

| Table | Rows before | Rows after | Checksum before | Checksum after | Same? |
|---|---|---|---|---|---|
| app_ratings | 41 | 41 | 696ae9611679f9c1aa6d7176f2c18666 | 696ae9611679f9c1aa6d7176f2c18666 | yes |
| community_comments | 0 | 0 | d41d8cd98f00b204e9800998ecf8427e | d41d8cd98f00b204e9800998ecf8427e | yes |
| community_posts | 5 | 5 | 6d0c11625527081d262f4c3768044f1c | 6d0c11625527081d262f4c3768044f1c | yes |
| community_reactions | 11 | 11 | 5781fefa638bc5b1e32a4efdc72ed6c3 | 5781fefa638bc5b1e32a4efdc72ed6c3 | yes |
| email_otps | 59 | 59 | d49c234a71c899463623f263cb7ff4de | d49c234a71c899463623f263cb7ff4de | yes |
| gallery_images | 6 | 6 | ee9788e218cfa60791f554deefe565ec | ee9788e218cfa60791f554deefe565ec | yes |
| match_predictions | 0 | 0 | d41d8cd98f00b204e9800998ecf8427e | d41d8cd98f00b204e9800998ecf8427e | yes |
| match_scorecards | 33 | 33 | 4e56cb8a2ac159dcb1c4dadbc87afe63 | 4e56cb8a2ac159dcb1c4dadbc87afe63 | yes |
| matches | 33 | 33 | 1eb50e4c1a358f3f3014e733c0e266d0 | 1eb50e4c1a358f3f3014e733c0e266d0 | yes |
| players | 227 | 227 | cd0e2c256ebada833e35ec6f1fb094c3 | cd0e2c256ebada833e35ec6f1fb094c3 | yes |
| points_table | 30 | 30 | aefff42969ad13d2375b31e79ee22de3 | aefff42969ad13d2375b31e79ee22de3 | yes |
| potm_votes | 0 | 0 | d41d8cd98f00b204e9800998ecf8427e | d41d8cd98f00b204e9800998ecf8427e | yes |
| pwa_installs | 9 | 9 | 30b161d14af5709b6c298563e1a2d1e2 | 30b161d14af5709b6c298563e1a2d1e2 | yes |
| site_stats | 3 | 3 | 9f5806bda62d8218eed19cc3fc96ae32 | 9f5806bda62d8218eed19cc3fc96ae32 | yes |
| teams | 18 | 18 | 3767e7fc628bdbb9d7a1481a51f3122d | 3767e7fc628bdbb9d7a1481a51f3122d | yes |
| tournament_settings | 4 | 4 | 3c82f2287092d5dfadbb8f7a83ed4d12 | 3c82f2287092d5dfadbb8f7a83ed4d12 | yes |
| user_roles | 0 | 1 | d41d8cd98f00b204e9800998ecf8427e | 9d7390770eb772ad440b9f9d1cdc510c | NO |
| ~columns | 152 | 152 | 4735664569bac6919c63bcce9c0ef2b8 | 4735664569bac6919c63bcce9c0ef2b8 | yes |
| ~constraints | 50 | 50 | 231f7e843f95e56d57a66c061402a07c | 231f7e843f95e56d57a66c061402a07c | yes |
| ~policies | 66 | 66 | eddf801e004d036ce450b55c6fb3e335 | eddf801e004d036ce450b55c6fb3e335 | yes |
| ~system_fk_triggers | 72 | 72 | - | - | yes |
| ~triggers | 2 | 2 | 8a9ee64c74731fb92621ce3c63229f6b | 8a9ee64c74731fb92621ce3c63229f6b | yes |

Rows starting with ~ are the structure of the existing tables: columns, constraints, security rules, triggers and system foreign-key triggers.

Only difference: `user_roles` gained the one admin row for the owner’s chosen account, added at the owner's request.
