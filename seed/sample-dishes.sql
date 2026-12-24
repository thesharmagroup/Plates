-- Sample dishes from the approved design. Removed at launch: DELETE FROM products WHERE is_sample = 1;
INSERT OR IGNORE INTO products (id, slug, words, kind, pattern, ink, tagline, description, price_cents, sale_price_cents, photos, christmas, featured, is_new, sold, added_at, is_sample) VALUES
('s1', 'dainty-as', 'Dainty As Fuck', 'cup', 'poin', 'black', 'Poinsettias, a gold rim and very good manners.', '', 3200, NULL, '[]', 1, 1, 1, 0, 1796140800000, 1),
('s2', 'kindly-off', 'Kindly Fuck Off', 'plate', 'rose', 'black', 'Pink roses for the politest way to say it.', '', 3800, NULL, '[]', 0, 1, 1, 0, 1796137200000, 1),
('s3', 'not-today', 'Not Today, Arsehole', 'plate', 'oak', 'brown', 'Autumn leaves and a firm boundary.', '', 3800, NULL, '[]', 0, 0, 1, 0, 1796133600000, 1),
('s4', 'kindly-off-teacup', 'Kindly Fuck Off', 'cup', 'holly', 'red', 'Holly berries and a festive warning.', '', 3200, NULL, '[]', 1, 0, 1, 0, 1796130000000, 1),
('s5', 'absolute-show', 'Absolute Shit Show', 'plate', 'blue', 'blue', 'Forget-me-nots, for the days you would rather forget.', '', 3600, NULL, '[]', 0, 0, 1, 0, 1796126400000, 1),
('s6', 'merry-christmas', 'Merry Fucking Christmas', 'plate', 'poin', 'black', 'The centrepiece of a very honest Christmas dinner.', '', 4200, NULL, '[]', 1, 1, 1, 0, 1796122800000, 1),
('s7', 'mind-your-own-business', 'Mind Your Own Damn Business', 'plate', 'rose', 'red', 'For the relative who asks too many questions.', '', 4400, NULL, '[]', 0, 0, 0, 0, 1796119200000, 1),
('s8', 'dainty-as-teacup', 'Dainty As Fuck', 'cup', 'blue', 'black', 'Blue florals, a delicate handle, a filthy mouth.', '', 3400, 2800, '[]', 0, 0, 0, 0, 1796115600000, 1),
('s9', 'eat-your-supper', 'Eat Your Damn Supper', 'plate', 'blue', 'blue', 'Dinner time, non-negotiable.', '', 3800, NULL, '[]', 0, 0, 0, 0, 1796112000000, 1),
('s10', 'this-is-probably-gin', 'This Is Probably Gin', 'cup', 'rose', 'black', 'It is not tea.', '', 3000, NULL, '[]', 0, 0, 0, 0, 1796108400000, 1),
('s11', 'bless-this-show', 'Bless This Shit Show', 'plate', 'oak', 'brown', 'A blessing for the whole household.', '', 4000, 3000, '[]', 0, 0, 0, 0, 1796104800000, 1),
('s12', 'go-home', 'Go Home, Bitches', 'plate', 'holly', 'red', 'For the end of the party.', '', 4000, NULL, '[]', 1, 0, 0, 0, 1796101200000, 1),
('s13', 'tea', 'Tea, Bitch?', 'cup', 'oak', 'brown', 'Hospitality, but make it honest.', '', 3200, NULL, '[]', 0, 0, 0, 0, 1796097600000, 1),
('s14', 'nobody-asked-you', 'Nobody Asked You', 'plate', 'rose', 'black', 'Roses for unsolicited advice.', '', 4200, 3400, '[]', 0, 0, 0, 0, 1796094000000, 1),
('s15', 'not-before-coffee', 'Not Before Coffee', 'cup', 'blue', 'blue', 'Morning rules, in gold trim.', '', 3200, 2600, '[]', 0, 0, 0, 0, 1796090400000, 1),
('s16', 'classy-as', 'Classy As Fuck', 'plate', 'rose', 'black', 'Gone to a good home.', '', 3800, NULL, '[]', 0, 0, 0, 1, 1796086800000, 1);
