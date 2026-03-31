

class PubSub {
    constructor() {
        this.subscribers = {};
    }

    subscribe(event, callback) {
        if (!this.subscribers[event]) {
            this.subscribers[event] = [];
        }
        this.subscribers[event].push(callback);
    }

    publish(event, data) {
        if (this.subscribers[event]) {
            this.subscribers[event].forEach(callback => callback(data));
        }
    }

    unsubscribe(eventType, callback) {
        if (!subscribers[eventType]) return;
    
        // Remove the callback from the array
        subscribers[eventType] = subscribers[eventType].filter(sub => sub !== callback);
    
        // Optional: Clean up if no subscribers remain
        if (subscribers[eventType].length === 0) {
            delete subscribers[eventType];
        }
    
        console.log(`[UNSUBSCRIBE] Removed subscriber from "${eventType}"`);
    }
}

module.exports = new PubSub();