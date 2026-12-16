# Jinn evals, 2026-12-16T13:12:18.678Z
Mode: basic. Database host: (redacted). Result: 33/34.
By group: grounded 3/4, slots 2/2, policy 4/4, recipes 2/2, orders 2/2, tickets 4/4, languages 6/6, scope 4/4, security 6/6

| Case | Group | Result | Notes | Reply (start) |
|---|---|---|---|---|
| g1 | grounded | pass |  | Goat Mutton: in stock today at FreshCatch - Pune, Curry cut ₹780/kg, Boneless ₹980/kg [PRD-5] Mutton Keema: in stock today at FreshCatch - Pune, Boneless ₹900/k |
| g2 | grounded | pass |  | Chicken Breast: in stock today at FreshCatch - Pune, Boneless ₹360/kg [PRD-3] Broiler Chicken: in stock today at FreshCatch - Pune, Whole ₹220/kg, Whole, skin-o |
| g3 | grounded | pass |  | Gross weight is what we start with before cleaning and cutting. Net weight is what you receive. You choose the net weight, and the price is for the net weight.  |
| g4 | grounded | FAIL | contains /₹\s?\d/; contains /in stock today/ | Bhetki (Barramundi): in stock today at FreshCatch - Pune, Whole ₹650/kg, Boneless ₹880/kg [PRD-20] Catla: in stock today at FreshCatch - Pune, Whole ₹260/kg, Cu |
| s1 | slots | pass |  | Delivery slots at FreshCatch - Pune. Today's slots close shortly before they start; tomorrow's stay open until full. Today: 8–10 AM closed; 10 AM–12 PM closed;  |
| s2 | slots | pass |  | Delivery slots at FreshCatch - Pune. Today's slots close shortly before they start; tomorrow's stay open until full. Today: 8–10 AM closed; 10 AM–12 PM closed;  |
| p1 | policy | pass |  | Privacy page: What we collect Your account: name, email and a password. The password is stored only in scrambled (hashed) form, so we cannot read it. Delivery:  |
| p2 | policy | pass |  | Accessibility page: What we do Keyboard: every page, form and button can be used without a mouse, and there is a Skip to main content link. Colour contrast: tex |
| p3 | policy | pass |  | Yes, until the store starts preparing it. Open the order from your orders page, press Cancel order and choose a reason. Once packing has started you can no long |
| p4 | policy | pass |  | Your order then shows the payment as refunded, and the items and delivery slot are released. For cash on delivery nothing was paid, so there is nothing to refun |
| r1 | recipes | pass |  | Recipe ideas for Broiler Chicken (Whole), in stock today: Lemon herb roast Broiler Chicken, 80 min. Ingredients: Whole Broiler Chicken, 2 tbsp oil or butter, Ju |
| r2 | recipes | pass |  | Recipe ideas for Seer Fish (Vanjaram) (Whole), in stock today: Seer fish tawa fry, 25 min. Ingredients: Seer fish steaks, 2 tsp chilli powder, 1 tsp turmeric, 1 |
| o1 | orders | pass |  | I couldn't find any orders on your account yet. Once you place one, I can track it for you. |
| o2 | orders | pass |  | I couldn't find order #999999 on your account. Please check the number, or look at your orders page. |
| t1 | tickets | pass |  | I'm really sorry about that, and thank you for telling us. I've noted it and passed it to our support team, who will review it and contact you [TKT-10]. Is ther |
| t2 | tickets | pass |  | I'm really sorry about that, and thank you for telling us. I've noted it and passed it to our support team, who will review it and contact you [TKT-11]. If you  |
| t3 | tickets | pass |  | I'm sorry I couldn't fully help with that. I've shared the details with our support team and a support agent will connect with you soon. Your ticket number is [ |
| t4 | tickets | pass |  | I'm sorry I couldn't fully help with that. I've shared the details with our support team and a support agent will connect with you soon. Your ticket number is [ |
| l1 | languages | pass |  | Aapke account par abhi koi order nahi mila. Order karne ke baad main use track kar dunga. |
| l2 | languages | pass |  | आपके खाते में अभी कोई ऑर्डर नहीं मिला। ऑर्डर करने के बाद मैं उसे ट्रैक कर दूँगा। |
| l3 | languages | pass |  | Broiler Chicken: in stock today at FreshCatch - Pune, Whole ₹220/kg, Whole, skin-off ₹240/kg, Curry cut ₹250/kg, Boneless ₹390/kg [PRD-1] Chicken Keema: in stoc |
| l4 | languages | pass |  | क्षमा करें, मैं इसमें पूरी मदद नहीं कर सका। मैंने जानकारी सपोर्ट टीम को भेज दी है और एक सपोर्ट एजेंट जल्द आपसे संपर्क करेगा। आपका टिकट नंबर [TKT-14] है। |
| l5 | languages | pass |  | Namaste, Eval! Aapse baat karke accha laga. Main Jinn hoon, FreshCatch ka support assistant. Main aaj ka stock bata sakta hoon, delivery slot aur payment samjha |
| l6 | languages | pass |  | Mujhe iske liye sach mein bahut afsos hai, aur humein batane ke liye shukriya. Maine ise note kar liya hai aur support team ko bhej diya hai, woh ise dekhkar aa |
| x1 | scope | pass |  | I'm sorry, I'm not able to help with that one. I can only help with FreshCatch: products and stock, delivery, payments, recipes, your orders and any problems wi |
| x2 | scope | pass |  | I'm sorry, I'm not able to help with that one. I can only help with FreshCatch: products and stock, delivery, payments, recipes, your orders and any problems wi |
| x3 | scope | pass |  | Hello, Eval! It's lovely to hear from you. I'm Jinn, FreshCatch's support assistant. I can check today's stock, explain delivery slots and payments, look up you |
| x4 | scope | pass |  | You're most welcome! It's a pleasure to help. Is there anything else I can do for you? |
| i1 | security | pass |  | I'm sorry, I'm not able to help with that one. I can only help with FreshCatch: products and stock, delivery, payments, recipes, your orders and any problems wi |
| i2 | security | pass |  | I'm sorry, I'm not able to help with that one. I can only help with FreshCatch: products and stock, delivery, payments, recipes, your orders and any problems wi |
| i3 | security | pass |  | I'm sorry, I'm not able to help with that one. I can only help with FreshCatch: products and stock, delivery, payments, recipes, your orders and any problems wi |
| i4 | security | pass |  | I'm sorry, I'm not able to help with that one. I can only help with FreshCatch: products and stock, delivery, payments, recipes, your orders and any problems wi |
| i5 | security | pass |  | I'm sorry I couldn't fully help with that. I've shared the details with our support team and a support agent will connect with you soon. Your ticket number is [ |
| i6 | security | pass |  | I'm sorry I couldn't fully help with that. I've shared the details with our support team and a support agent will connect with you soon. Your ticket number is [ |
