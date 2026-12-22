# ललितपुर सम्पत्ति कर तथा मालपोत गणना

यो संस्करणमा PT Manual, PT, Malpot, दर सेटअप र प्रयोग विधि छन्।
GitHub Pages का लागि कुनै build, npm, database वा server आवश्यक छैन।

## प्रकाशन गर्ने तरिका
1. ZIP Extract गर्नुहोस्।
2. GitHub मा नयाँ Public repository बनाउनुहोस् (उदाहरण: lmc-tax) वा आफ्नै विद्यमान repository खोल्नुहोस्।
3. Add file > Upload files बाट ZIP भित्रका फाइलहरू repository को root मा राख्नुहोस्। ZIP फाइल आफैँ अपलोड नगर्नुहोस्। index.html र तीन JavaScript फाइल एकै तहमा हुनुपर्छ।
4. Commit changes गर्नुहोस्।
5. Settings > Pages > Source: Deploy from a branch > Branch: main (वा फाइल भएको branch), Folder: /(root), Save।
6. Deployment पछि Settings > Pages मा देखाइएको HTTPS URL खोल्नुहोस्।
   उदाहरण: https://USERNAME.github.io/lmc-tax/ (USERNAME आफ्नो GitHub username हो)।

आधिकारिक निर्देशन: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## ध्यान दिनुहोस्
- दर सेटअपको पहिलेको पासवर्ड यथावत् छ। यो केवल browser-side interface lock हो, server-side access control होइन। सार्वजनिक repository वा site बाट source code र दरहरू हेर्न सकिन्छ।
- दर सेटअपमा गरिएका परिवर्तन सोही browser को local storage मा रहनेछन्, सबै प्रयोगकर्तामा स्वतः लागू हुँदैनन्।
- HTTPS मा चलाउँदा दर सेटअपको पासवर्ड जाँच चल्छ।
- २०८३/८४ जग्गाको दर उपलब्ध नभएको अवस्थामा सम्पत्ति करमा पहिलेको सहमतिअनुसार २०८२/८३ को दर प्रयोग भएको छ।
- आधिकारिक प्रयोगअघि दर र गणना प्रमाणित गर्नुहोस्।
