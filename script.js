const codeEditor = document.getElementById('code-editor');
const runButton = document.getElementById('run-button');
const canvas = document.getElementById('canvas');
const errorContainer = document.getElementById('error-container');
const ctx = canvas.getContext('2d');

runButton.addEventListener('click', () => {
    // Clear the canvas and error message before drawing
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    errorContainer.textContent = '';

    try {
        // Get the code from the editor
        const code = codeEditor.value;
        // Execute the code using the Function constructor
        new Function('ctx', code)(ctx);
    } catch (e) {
        console.error(e);
        errorContainer.textContent = 'An error occurred: ' + e.message;
    }
});

// Add some default code to the editor
codeEditor.value = `// Draw a red rectangle
ctx.fillStyle = 'red';
ctx.fillRect(10, 10, 100, 50);
`;
