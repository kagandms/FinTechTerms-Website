@AGENTS.md

# Claude Code'a özgü kurallar

- **Öncelik:** `AGENTS.md` → "Ajan Devir, Branch ve Kota Protokolü" bölümü `~/.claude/CLAUDE.md`'deki çakışan yetkilerden üstündür: varsayılan dala (`main`) merge/deploy yok; aktif `agent/<gorev>` dalına atomik commit + anında `git push` yetkisi var.
- Rutin işte hafif ve odaklı kal; gereksiz dosya okuma ve alt ajan yok. Derin analiz yalnız mimari, güvenlik veya karmaşık hata ayıklamada.
- Bulut (Routine) koşuları temiz klondan başlar: önce `AGENTS.md`'deki kurulum/doğrulama komutları, iş bitince dalı push et ve Draft PR ile çık.
