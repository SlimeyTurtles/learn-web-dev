function setFlashMessageFadeOut(messageElement) {
    setTimeout(function() {
        let currentOpacity = 1.0;
        let timer = setInterval(() => {
            if (currentOpacity < 0.01) {
                clearInterval(timer);
                messageElement.remove();
            }
            currentOpacity -= 0.05;
            messageElement.style.opacity = currentOpacity;
        }, 15);
    }, 4000);
}

function addFlashFromFrontend(message) {
    let flashMessageDiv = document.createElement("div");
    let innerMessageDiv = document.createElement("div");
    let textNode = document.createTextNode(message);
    innerMessageDiv.appendChild(textNode);
    flashMessageDiv.appendChild(innerMessageDiv);
    flashMessageDiv.setAttribute("id", "flash-message");
    innerMessageDiv.setAttribute("class", "alert alert-info");
    document.getElementsByTagName("body")[0].appendChild(flashMessageDiv);
    setFlashMessageFadeOut(flashMessageDiv);
}

var flashElement = document.getElementById("flash-message");

if (flashElement) {
    setFlashMessageFadeOut(flashElement);
}