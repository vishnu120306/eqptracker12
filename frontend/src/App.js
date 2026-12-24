import React from 'react';

function App() {
    return (
        <div style={{
            fontFamily: 'Arial',
            background: '#f1f5f9',
            minHeight: '100vh',
            padding: '40px'
        }}>
            <h1 style={{color: '#1e40af'}}>
                Equipment Tracker
            </h1>

            <div style={{
                background: 'white',
                padding: '30px',
                borderRadius: '12px',
                maxWidth: '800px'
            }}>
                <h2>Welcome!</h2>
                <p>Your Equipment Tracker frontend is running.</p>
            </div>
        </div>
    );
}

export default App;