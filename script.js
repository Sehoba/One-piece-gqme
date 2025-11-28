const randomNumber = Math.floor(Math.random() * 100) + 1;
const guessField = document.getElementById('guessField');
const message = document.getElementById('message');
const submitButton = document.querySelector('button');

function submitGuess() {
    const userGuess = Number(guessField.value);

    if (userGuess < 1 || userGuess > 100 || isNaN(userGuess)) {
        message.textContent = 'Please enter a valid number between 1 and 100.';
        message.style.color = 'red';
        guessField.value = '';
        guessField.focus();
        return;
    }

    if (userGuess === randomNumber) {
        message.textContent = 'Congratulations! You guessed the number.';
        message.style.color = 'green';
        guessField.disabled = true;
        submitButton.disabled = true;
    } else if (userGuess > randomNumber) {
        message.textContent = 'Too high! Try again.';
        message.style.color = 'red';
    } else {
        message.textContent = 'Too low! Try again.';
        message.style.color = 'red';
    }

    guessField.value = '';
    guessField.focus();
}

submitButton.addEventListener('click', submitGuess);
