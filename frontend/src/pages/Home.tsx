import React from 'react';
import UploadForm from '../components/UploadForm';
import VideoList from '../components/VideoList';

const Home: React.FC = () => {
    return (
        <div className="home">
            <h1>Asynchronous Video Processing System</h1>
            <UploadForm />
            <VideoList />
        </div>
    );
};

export default Home;