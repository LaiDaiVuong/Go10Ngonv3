module.exports = { content: ['./index.html','./*.tsx','./components/**/*.tsx','./utils/**/*.ts'],
        theme: {
          extend: {
            colors: {
              primary: '#3b82f6',
              secondary: '#10b981',
              accent: '#f59e0b',
              dark: '#1e293b',
              'kid-blue': '#60a5fa',
              'kid-yellow': '#fcd34d',
              'kid-pink': '#f472b6',
            },
            animation: {
              'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
              'fall': 'fall 5s linear forwards',
              'bounce-in': 'bounceIn 0.5s cubic-bezier(0.8, 0, 1, 1)',
            },
            keyframes: {
              fall: {
                '0%': { transform: 'translateY(-20px)', opacity: '0' },
                '10%': { opacity: '1' },
                '100%': { transform: 'translateY(100vh)', opacity: '1' },
              },
              bounceIn: {
                '0%, 100%': { transform: 'scale(1)' },
                '50%': { transform: 'scale(1.1)' },
              }
            }
          },
        },
      };
