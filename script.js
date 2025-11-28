function executeCode(code, ctx, errorContainer, canvas) {
    // Clear the canvas and error message before drawing
    if (canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    errorContainer.textContent = '';

    try {
        // Execute the code using the Function constructor
        new Function('ctx', code)(ctx);
    } catch (e) {
        console.error(e);
        errorContainer.textContent = 'An error occurred: ' + e.message;
    }
}

if (typeof document !== 'undefined') {
    const codeEditor = document.getElementById('code-editor');
    const runButton = document.getElementById('run-button');
    const canvas = document.getElementById('canvas');
    const errorContainer = document.getElementById('error-container');
    const ctx = canvas ? canvas.getContext('2d') : null;

    if (runButton && ctx) {
        runButton.addEventListener('click', () => {
            const code = codeEditor.value;
            executeCode(code, ctx, errorContainer, canvas);
        });

        // Add some default code to the editor
        codeEditor.value = `// Draw a red rectangle
ctx.fillStyle = 'red';
ctx.fillRect(10, 10, 100, 50);
`;
    }
}

module.exports = { executeCode };
