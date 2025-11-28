const { executeCode } = require('./script');

describe('executeCode', () => {
    let mockCtx;
    let mockErrorContainer;
    let mockCanvas;

    beforeEach(() => {
        mockCtx = {
            clearRect: jest.fn(),
            fillRect: jest.fn(),
        };
        mockErrorContainer = {
            textContent: '',
        };
        mockCanvas = {
            width: 600,
            height: 400,
        };
    });

    test('should execute valid code and draw on canvas', () => {
        const code = `ctx.fillRect(10, 10, 100, 50);`;
        executeCode(code, mockCtx, mockErrorContainer, mockCanvas);
        expect(mockCtx.clearRect).toHaveBeenCalledWith(0, 0, 600, 400);
        expect(mockCtx.fillRect).toHaveBeenCalledWith(10, 10, 100, 50);
        expect(mockErrorContainer.textContent).toBe('');
    });

    test('should handle errors in the code and display an error message', () => {
        const code = `invalid code`;
        executeCode(code, mockCtx, mockErrorContainer, mockCanvas);
        expect(mockCtx.clearRect).toHaveBeenCalledWith(0, 0, 600, 400);
        expect(mockErrorContainer.textContent).toContain('An error occurred:');
    });
});
