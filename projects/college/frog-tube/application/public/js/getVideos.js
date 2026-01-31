async function fetchPhotos() {
    const response = await fetch('https://jsonplaceholder.typicode.com/albums/2/photos');
    const photos = await response.json();
    return photos;
}

function createVideoElement(photo) {
    const videoDiv = document.createElement('div');
    videoDiv.className = 'video';
    
    videoDiv.innerHTML = `
        <a href="viewpost.html" target="_blank">
            <img class="thumbnail" src="${photo.thumbnailUrl}" alt="${photo.title}">
        </a>
        <div class="info">
            <img class="channel-icon" src="${photo.thumbnailUrl}" alt="Channel Icon">
            <div>
                <h3 class="title">${photo.title}</h3>
                <p class="channel-name">Channel Name</p>
                <p class="stats">3.9M views ● 7 days ago</p>
            </div>
        </div>
    `;

    // Add click event listener to fade out and remove the element
    videoDiv.addEventListener('click', () => {
        videoDiv.style.transition = 'opacity 0.5s';
        videoDiv.style.opacity = 0;
        setTimeout(() => {
            videoDiv.remove();
            updatePhotoCount(-1);
        }, 500); // Match the duration with the CSS transition
    });

    return videoDiv;
}

function updatePhotoCount(change) {
    const photoCountDiv = document.getElementById('photo-count');
    const currentCount = parseInt(photoCountDiv.textContent.split(': ')[1]);
    const newCount = currentCount + change;
    photoCountDiv.textContent = `Photos: ${newCount}`;
}

async function populateVideos() {
    const photos = await fetchPhotos();
    const videoContainer = document.getElementById('video-container');
    
    photos.forEach(photo => {
        const videoElement = createVideoElement(photo);
        videoContainer.appendChild(videoElement);
    });

    updatePhotoCount(photos.length);
}
