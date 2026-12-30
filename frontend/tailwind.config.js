export default {content: ["./index.html", "./src/**/*.{js,jsx}"], ...({
      theme: {
        // Research-based breakpoints
        screens: { 'xs': '400px', 'sm': '640px', 'md': '768px', 'lg': '1024px', 'xl': '1280px', '2xl': '1536px' },
        extend: {
          colors: {
            brand: {50:'#edf7f4',100:'#d8e9e4',200:'#b8d4cb',300:'#8cb9ac',400:'#63998a',500:'#397667',600:'#256455',700:'#1e5348',800:'#17453b',900:'#11372f',950:'#08241e'},
            accent: {50:'#ecfdf5',100:'#d1fae5',200:'#a7f3d0',300:'#6ee7b7',400:'#34d399',500:'#10b981',600:'#059669',700:'#047857',800:'#065f46',900:'#064e3b'},
            ink: {50:'#fafaf9',100:'#f5f5f4',200:'#e7e5e4',300:'#d6d3d1',400:'#a8a29e',500:'#78716c',600:'#57534e',700:'#44403c',800:'#292524',900:'#1c1917',950:'#0c0a09'},
            cream: {50:'#ffffff',100:'#f6f7f4',200:'#edf1eb',300:'#dce4dc'},
          },
          fontFamily: { sans:['Inter','system-ui','sans-serif'], serif:['Georgia','serif'] },
          boxShadow: { warm:'0 4px 20px -2px rgba(16,42,67,0.12)', 'warm-lg':'0 10px 40px -4px rgba(16,42,67,0.18)' },
        },
      },
    })}
